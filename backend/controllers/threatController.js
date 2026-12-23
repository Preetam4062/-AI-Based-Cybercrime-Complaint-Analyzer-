// @desc    Lookup Threat Intelligence by IOC
// @route   GET /api/threats/lookup
// @access  Private

const NVD_API_URL =
  'https://services.nvd.nist.gov/rest/json/cves/2.0';


// ============================================================
// CVSS DATA
// ============================================================

const getCvssData = (vulnerability) => {
  const metrics = vulnerability.metrics || {};

  // Prefer NVD CVSS v3.1, then v4.0, then v3.0
  const metric =
    metrics.cvssMetricV31?.[0] ||
    metrics.cvssMetricV40?.[0] ||
    metrics.cvssMetricV30?.[0] ||
    null;

  if (!metric) {
    return {
      cvss: null,
      severity: 'UNKNOWN',
      vector: null,
      version: null,
    };
  }

  return {
    cvss: metric.cvssData?.baseScore ?? null,

    severity:
      metric.cvssData?.baseSeverity ||
      metric.baseSeverity ||
      'UNKNOWN',

    vector:
      metric.cvssData?.vectorString ?? null,

    version:
      metric.cvssData?.version ?? null,
  };
};


// ============================================================
// DESCRIPTION
// ============================================================

const getDescription = (descriptions = []) => {
  const english = descriptions.find(
    (item) => item.lang === 'en'
  );

  return (
    english?.value ||
    'No description available from NVD.'
  );
};


// ============================================================
// CWE
// ============================================================

const getCwe = (weaknesses = []) => {
  const cwes = [];

  for (const weakness of weaknesses) {
    const description =
      weakness.description?.find(
        (item) => item.lang === 'en'
      );

    if (description?.value) {
      cwes.push(description.value);
    }
  }

  if (cwes.length === 0) {
    return 'Not available';
  }

  return [...new Set(cwes)].join(', ');
};


// ============================================================
// CPE PARSER
// ============================================================

const parseCpe = (criteria) => {
  if (!criteria) return null;

  /*
    CPE 2.3 format:

    cpe:2.3:a:vendor:product:version:...
  */

  const parts = criteria.split(':');

  if (parts.length < 6) {
    return null;
  }

  const part = parts[2];
  const vendor = parts[3];
  const product = parts[4];
  const version = parts[5];

  if (!vendor || !product) {
    return null;
  }

  const cleanVendor = vendor
    .replace(/\\([:.])/g, '$1')
    .replace(/_/g, ' ');

  const cleanProduct = product
    .replace(/\\([:.])/g, '$1')
    .replace(/_/g, ' ');

  let result = `${cleanVendor} ${cleanProduct}`;

  if (
    version &&
    version !== '*' &&
    version !== '-'
  ) {
    const cleanVersion = version
      .replace(/\\([:.])/g, '$1');

    result += ` ${cleanVersion}`;
  }

  return result;
};


// ============================================================
// AFFECTED PRODUCTS
// ============================================================

const getAffectedProducts = (
  configurations = []
) => {
  const products = [];

  const addProduct = (value) => {
    if (
      value &&
      !products.includes(value)
    ) {
      products.push(value);
    }
  };


  const extractNodes = (nodes = []) => {
    for (const node of nodes) {

      // ----------------------------------------
      // CPE MATCHES
      // ----------------------------------------

      if (Array.isArray(node.cpeMatch)) {

        for (const cpe of node.cpeMatch) {

          const parsed =
            parseCpe(cpe.criteria);

          if (parsed) {
            addProduct(parsed);
          }

        }
      }


      // ----------------------------------------
      // CHILD NODES
      // ----------------------------------------

      if (Array.isArray(node.children)) {
        extractNodes(node.children);
      }

    }
  };


  extractNodes(configurations);


  if (products.length === 0) {
    return 'Affected product information not available';
  }


  return products
    .slice(0, 12)
    .join(', ');
};


// ============================================================
// REFERENCES
// ============================================================

const getReferences = (
  references = []
) => {

  return references
    .slice(0, 3)
    .map((reference) => ({
      title:
        reference.tags?.length
          ? reference.tags.join(', ')
          : 'Reference',

      url: reference.url,
    }));

};


// ============================================================
// MAIN CONTROLLER
// ============================================================

exports.lookupThreat = async (req, res) => {

  try {

    const {
      query,
      type,
    } = req.query;


    // ========================================================
    // VALIDATION
    // ========================================================

    if (
      !query ||
      !query.trim()
    ) {

      return res.status(400).json({
        success: false,
        error:
          'A search query is required.',
      });

    }


    const cleanQuery =
      query.trim();


    // ========================================================
    // CVE LOOKUP
    // REAL NVD DATA
    // ========================================================

    if (
      type === 'cve' ||
      /^CVE-\d{4}-\d{4,7}$/i.test(
        cleanQuery
      )
    ) {

      const cveId =
        cleanQuery.toUpperCase();


      console.log(
        `[NVD] Looking up ${cveId}`
      );


      const response =
        await fetch(
          `${NVD_API_URL}?cveId=${encodeURIComponent(
            cveId
          )}`,
          {
            headers: {
              Accept:
                'application/json',
              'User-Agent':
                'CyberSense-AI-Platform/1.0',
            },
          }
        );


      // ======================================================
      // NVD ERROR
      // ======================================================

      if (!response.ok) {

        console.error(
          '[NVD ERROR]',
          response.status,
          response.statusText
        );


        return res.status(502).json({
          success: false,
          error:
            'Unable to retrieve CVE information from NVD.',
        });

      }


      const nvdData =
        await response.json();


      // ======================================================
      // CVE NOT FOUND
      // ======================================================

      if (
        !nvdData.vulnerabilities ||
        nvdData.vulnerabilities.length === 0
      ) {

        return res.status(404).json({
          success: false,
          error:
            `CVE ${cveId} was not found in the NVD database.`,
        });

      }


      // ======================================================
      // GET CVE
      // ======================================================

      const vulnerability =
        nvdData
          .vulnerabilities[0]
          .cve;


      // ======================================================
      // EXTRACT DATA
      // ======================================================

      const cvssData =
        getCvssData(
          vulnerability
        );


      const description =
        getDescription(
          vulnerability.descriptions
        );


      const cwe =
        getCwe(
          vulnerability.weaknesses
        );


      const affectedProducts =
        getAffectedProducts(
          vulnerability.configurations
        );


      const references =
        getReferences(
          vulnerability.references
        );


      // ======================================================
      // RESPONSE
      // ======================================================

      const intelData = {

        type: 'cve',

        indicator: cveId,

        source:
          'NIST National Vulnerability Database',


        // --------------------------------------
        // DESCRIPTION
        // --------------------------------------

        description,


        // --------------------------------------
        // CVSS
        // --------------------------------------

        severity:
          cvssData.severity,

        cvss:
          cvssData.cvss,

        cvssVersion:
          cvssData.version,

        cvssVector:
          cvssData.vector,


        // --------------------------------------
        // CWE
        // --------------------------------------

        cwe,


        // --------------------------------------
        // AFFECTED PRODUCTS
        // --------------------------------------

        affectedProducts,


        // --------------------------------------
        // REFERENCES
        // --------------------------------------

        references,

      };


      console.log(
        `[NVD] ${cveId} successfully retrieved`
      );


      return res.status(200).json({

        success: true,

        data: intelData,

      });

    }


    // ========================================================
    // OTHER IOC TYPES
    // ========================================================
    //
    // DO NOT RETURN FAKE DATA.
    //
    // These will be connected to real intelligence
    // providers in the next Phase 2 steps.
    // ========================================================

    return res.status(501).json({

      success: false,

      error:
        'Live intelligence for this indicator type is not configured yet.',

      details:
        'CVE lookups currently use the NIST National Vulnerability Database.',

    });


  } catch (err) {

    console.error(
      '[THREAT INTELLIGENCE ERROR]',
      err
    );


    return res.status(500).json({

      success: false,

      error:
        'Threat intelligence lookup failed.',

      details:
        err.message,

    });

  }

};