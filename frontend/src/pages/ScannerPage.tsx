import React, { useState, useRef, useContext } from 'react';
import Papa from 'papaparse';
import { predictWithML } from '../services/api';
import { motion } from 'framer-motion';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ToastContext } from '../context/ToastContext';
import {
  CloudUpload,
  ScanSearch,
  ShieldAlert,
  Cpu,
  Database,
  Download,
  ShieldCheck,
  RefreshCw,
  Layers,
  FileCode,
  Check,
  X
} from 'lucide-react';
import { cn } from '@/lib/utils';

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const BATCH_SIZE = 500;
const SUPPORTED_FORMATS = ['CSV'];

const ML_FEATURES = [
  'FPT',
  'LPT',
  'FD',
  'FAMin',
  'FAMean',
  'FAMax',
  'FAStd',
  'FIMean',
  'FIMin',
  'FIMax',
  'FIStd',
  'DSCP_C',
  'DSCP_M',
  'DSCP_UV',
  'DSCP_S',
  'ECN_C',
  'ECN_M',
  'ECN_UV',
  'ECN_S',
  'FPC',
  'TPackets',
  'TBytes',
  'SBytes',
  'DBytes',
  'PLM',
  'FI',
  'FIAT',
  'BIAT',
  'ForwardPC',
  'BackwardPC',
  'FlowR',
  'FlowStd',
  'FlowV',
  'FH_M',
  'BH_M',
  'FAPS',
  'BAPS',
  'FBPP',
  'FFD',
  'Proto',
  'SDuration',
  'SPC',
  'SBCount',
  'BytesPS',
  'PacketsPS',
  'RTT',
  'HL_Sum',
  'HL_Mode',
  'HL_mean',
  'SYN_FC',
  'FIN_FC',
  'RST_FC',
  'PSH_FC',
  'URG_FC',
  'ECE_FC',
  'CWR_FC',
  'TCP_HD',
  'RCount',
  'DACount',
  'MPackets',
  'FThroughput',
  'BThroughput',
  'FJitter',
  'BJitter',
  'FBurst',
  'FEntropy',
  'PIA_Var',
  'PL',
  'PEntropy',
  'MP_Count',
  'BP_Count',
  'MGA_L',
  'MGA_UL',
  'SIT',
  'STT',
  'FIPD_Var',
  'BIPD_Var',
  'TCPWS_Sum',
  'TCPWS_Mean',
  'TCPWS_Mode',
  'HTTPRM_L',
  'HTTPRM_UL',
  'HTTPRM_M',
  'HTTPGetC',
  'HTTPPutC',
  'HTTPPostC',
  'HTTPOptC',
  'HTTP_SCL',
  'HTTP_SCUL:',
  'HTTP_SCM',
  'DNSQTL',
  'DNS_QTUL',
  'DNS_QTM',
  'DNS_RCL',
  'DNS_RCUL',
  'DNS_RCM',
  'MQTT_MTL',
  'MQTT_MTUL',
  'MQTT_MTM',
  'RTSP_ML',
  'RTSP_MUL',
  'RTSP_MM',
  'RTSP_SETUPC'
];

type RowPrediction = {
  row_index: number;
  prediction: string;
  label: number;
  confidence: number;
};

type MLResult = {
  prediction: string;
  label: number;
  confidence: number;
  total_flows: number;
  attack_flows: number;
  normal_flows: number;
  attack_percentage: number;
  average_confidence: number;
  model: string;
  features: number;
  row_predictions: RowPrediction[];
};

export default function ScannerPage() {
  const { showToast } = useContext(ToastContext);

  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const [scanState, setScanState] = useState<
    'idle' | 'scanning' | 'complete'
  >('idle');

  const [mlResult, setMlResult] =
    useState<MLResult | null>(null);

  const [rowPredictions, setRowPredictions] =
    useState<RowPrediction[]>([]);

  const [mlError, setMlError] =
    useState<string | null>(null);

  const [fileHash, setFileHash] =
    useState<string | null>(null);

  const [uploadProgress, setUploadProgress] = useState(0);
  const [validationProgress, setValidationProgress] = useState(0);
  const [preparationProgress, setPreparationProgress] = useState(0);
  const [classificationProgress, setClassificationProgress] = useState(0);

  const [activeStep, setActiveStep] = useState(0);

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const isAttack =
    mlResult?.prediction === 'Attack';

  const mlScore = mlResult
    ? Math.round(mlResult.confidence * 100)
    : null;

  /*
   * Threat score represents the attack percentage.
   * Normal traffic receives 0.
   */
  const threatScore = mlResult
    ? Math.round(
        mlResult.attack_percentage * 100
      ) / 100
    : null;

  const severityLevel = !mlResult
    ? '—'
    : !isAttack
      ? 'LOW RISK'
      : mlResult.attack_percentage >= 50
        ? 'CRITICAL RISK'
        : mlResult.attack_percentage >= 10
          ? 'HIGH RISK'
          : 'MEDIUM RISK';

  const threatCategory = !mlResult
    ? '—'
    : isAttack
      ? 'Network Attack Activity Detected'
      : 'Normal Network Traffic';

  // ============================================================
  // FILE HANDLING
  // ============================================================

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (
      e.type === 'dragenter' ||
      e.type === 'dragover'
    ) {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const validateAndSelectFile = (
    selectedFile: File
  ) => {
    if (selectedFile.size === 0) {
      showToast(
        'The selected file is empty.',
        'error'
      );
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      showToast(
        'File exceeds the maximum size limit of 20MB.',
        'error'
      );
      return;
    }

    if (
      !selectedFile.name
        .toLowerCase()
        .endsWith('.csv')
    ) {
      showToast(
        'Please select a CSV network-flow file.',
        'error'
      );
      return;
    }

    setFile(selectedFile);
    setScanState('idle');
    setMlResult(null);
    setRowPredictions([]);
    setMlError(null);
    setFileHash(null);

    setUploadProgress(0);
    setValidationProgress(0);
    setPreparationProgress(0);
    setClassificationProgress(0);
    setActiveStep(0);

    showToast(
      'File selected: ' + selectedFile.name,
      'info'
    );
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setDragActive(false);

    if (
      e.dataTransfer.files &&
      e.dataTransfer.files[0]
    ) {
      validateAndSelectFile(
        e.dataTransfer.files[0]
      );
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (
      e.target.files &&
      e.target.files[0]
    ) {
      validateAndSelectFile(
        e.target.files[0]
      );
    }

    e.target.value = '';
  };

  // ============================================================
  // SCANNING
  // ============================================================

  const startScanningProcess = async () => {
    if (!file) {
      showToast(
        'Please select a CSV file first.',
        'error'
      );
      return;
    }

    setScanState('scanning');

    setUploadProgress(0);
    setValidationProgress(0);
    setPreparationProgress(0);
    setClassificationProgress(0);
    setActiveStep(0);

    setMlResult(null);
    setRowPredictions([]);
    setMlError(null);

    try {
      // --------------------------------------------------------
      // STEP 1 — SHA-256
      // --------------------------------------------------------

      const fileBuffer =
        await file.arrayBuffer();

      const hashBuffer =
        await crypto.subtle.digest(
          'SHA-256',
          fileBuffer
        );

      const hashArray = Array.from(
        new Uint8Array(hashBuffer)
      );

      const hashHex = hashArray
        .map(byte =>
          byte
            .toString(16)
            .padStart(2, '0')
        )
        .join('');

      setFileHash(hashHex);
      setUploadProgress(100);
      setActiveStep(1);

      // --------------------------------------------------------
      // STEP 2 — READ CSV
      // --------------------------------------------------------

      const csvText = await file.text();

      if (!csvText.trim()) {
        throw new Error(
          'The CSV file is empty.'
        );
      }

      const parsed =
        Papa.parse<Record<string, string>>(
          csvText,
          {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: false
          }
        );

      if (parsed.errors.length > 0) {
        throw new Error(
          'CSV parsing failed: ' +
            parsed.errors[0].message
        );
      }

      if (
        !parsed.meta.fields ||
        parsed.meta.fields.length === 0
      ) {
        throw new Error(
          'The CSV file does not contain a valid header row.'
        );
      }

      if (
        !parsed.data ||
        parsed.data.length === 0
      ) {
        throw new Error(
          'The CSV file does not contain any data rows.'
        );
      }

      setValidationProgress(25);

      // --------------------------------------------------------
      // STEP 3 — VALIDATE 103 FEATURES
      // --------------------------------------------------------

      const headers = parsed.meta.fields;

      const missingFeatures =
        ML_FEATURES.filter(
          feature =>
            !headers.includes(feature)
        );

      if (missingFeatures.length > 0) {
        const preview =
          missingFeatures
            .slice(0, 5)
            .join(', ');

        throw new Error(
          'CSV is missing ' +
            missingFeatures.length +
            ' required ML feature(s). Missing: ' +
            preview +
            (missingFeatures.length > 5
              ? ', ...'
              : '')
        );
      }

      setValidationProgress(100);
      setActiveStep(2);

      // --------------------------------------------------------
      // STEP 4 — PREPARE ALL ROWS
      // --------------------------------------------------------

      const rows = parsed.data;

      const featureRows:
        Record<string, number>[] = [];

      for (const row of rows) {
        const featureData:
          Record<string, number> = {};

        for (const feature of ML_FEATURES) {
          const rawValue = row[feature];

          const numericValue =
            Number(rawValue);

          /*
           * Missing/non-numeric values are
           * converted to 0 so the scan
           * does not crash.
           */
          featureData[feature] =
            Number.isFinite(numericValue)
              ? numericValue
              : 0;
        }

        featureRows.push(featureData);
      }

      if (featureRows.length === 0) {
        throw new Error(
          'No usable network-flow records were found in the CSV.'
        );
      }

      setPreparationProgress(100);
      setActiveStep(3);

      // --------------------------------------------------------
      // STEP 5 — RANDOM FOREST BATCH CLASSIFICATION
      // --------------------------------------------------------

      let totalFlows = 0;
      let attackFlows = 0;
      let normalFlows = 0;

      let weightedConfidence = 0;
      let highestRelevantConfidence = 0;

      /*
       * Stores predictions for EVERY CSV row.
       */
      const allRowPredictions:
        RowPrediction[] = [];

      for (
        let start = 0;
        start < featureRows.length;
        start += BATCH_SIZE
      ) {
        const batch =
          featureRows.slice(
            start,
            start + BATCH_SIZE
          );

        const result =
          await predictWithML({
            rows: batch
          } as any);

        // ------------------------------------------------------
        // COLLECT ROW-LEVEL PREDICTIONS
        // ------------------------------------------------------

        if (
          Array.isArray(
            result.row_predictions
          )
        ) {
          const batchPredictions:
            RowPrediction[] =
              result.row_predictions.map(
                (
                  prediction: RowPrediction
                ) => ({
                  ...prediction,

                  /*
                   * Convert batch-local row index
                   * into the original CSV row index.
                   */
                  row_index:
                    start +
                    prediction.row_index
                })
              );

          allRowPredictions.push(
            ...batchPredictions
          );
        }

        // ------------------------------------------------------
        // VALIDATE ML RESPONSE
        // ------------------------------------------------------

        if (
          !result ||
          !result.prediction
        ) {
          throw new Error(
            'The ML service returned an invalid prediction response.'
          );
        }

        const batchTotal =
          Number(
            result.total_flows || 0
          );

        const batchAttack =
          Number(
            result.attack_flows || 0
          );

        const batchNormal =
          Number(
            result.normal_flows || 0
          );

        if (batchTotal <= 0) {
          throw new Error(
            'The ML service did not analyze any rows in a batch.'
          );
        }

        totalFlows += batchTotal;
        attackFlows += batchAttack;
        normalFlows += batchNormal;

        weightedConfidence +=
          Number(
            result.average_confidence || 0
          ) * batchTotal;

        highestRelevantConfidence =
          Math.max(
            highestRelevantConfidence,
            Number(
              result.confidence || 0
            )
          );

        const processed = Math.min(
          start + batch.length,
          featureRows.length
        );

        const progress =
          Math.round(
            (processed /
              featureRows.length) *
              100
          );

        setClassificationProgress(
          progress
        );

        setActiveStep(3);
      }

      // --------------------------------------------------------
      // SAVE ALL ROW PREDICTIONS
      // --------------------------------------------------------

      setRowPredictions(
        allRowPredictions
      );

      if (totalFlows === 0) {
        throw new Error(
          'No network-flow rows were successfully analyzed.'
        );
      }

      // --------------------------------------------------------
      // FINAL RESULT
      // --------------------------------------------------------

      const attackPercentage =
        (attackFlows / totalFlows) *
        100;

      const overallPrediction =
        attackFlows > 0
          ? 'Attack'
          : 'Normal';

      const averageConfidence =
        weightedConfidence /
        totalFlows;

      const finalResult: MLResult = {
        prediction:
          overallPrediction,

        label:
          overallPrediction === 'Attack'
            ? 1
            : 0,

        confidence:
          highestRelevantConfidence,

        total_flows:
          totalFlows,

        attack_flows:
          attackFlows,

        normal_flows:
          normalFlows,

        attack_percentage:
          Number(
            attackPercentage.toFixed(2)
          ),

        average_confidence:
          Number(
            averageConfidence.toFixed(4)
          ),

        model:
          'Random Forest',

        features:
          ML_FEATURES.length,

        row_predictions:
          allRowPredictions
      };

      setMlResult(finalResult);

      setClassificationProgress(100);
      setActiveStep(4);
      setScanState('complete');

      showToast(
        'ML analysis complete: ' +
          overallPrediction,
        overallPrediction === 'Attack'
          ? 'error'
          : 'success'
      );

    } catch (error) {
      console.error(
        '[SCANNER ML ERROR]',
        error
      );

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to analyze the selected file.';

      setMlError(message);
      setScanState('idle');

      showToast(
        message,
        'error'
      );
    }
  };

  // ============================================================
  // RESET
  // ============================================================

  const resetScan = () => {
    setFile(null);
    setScanState('idle');

    setUploadProgress(0);
    setValidationProgress(0);
    setPreparationProgress(0);
    setClassificationProgress(0);

    setActiveStep(0);

    setMlResult(null);
    setRowPredictions([]);
    setMlError(null);
    setFileHash(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // ============================================================
  // DOWNLOAD REPORT
  // ============================================================

  const downloadReport = () => {
    if (!mlResult || !file) {
      showToast(
        'Complete a scan before downloading the report.',
        'error'
      );
      return;
    }

    const scanTime =
      new Date().toLocaleString();

    const attackRows =
      rowPredictions.filter(
        row => row.label === 1
      );

    const report = [
      'CYBERSENSE SECURITY ARTIFACT REPORT',
      '====================================',
      '',

      'Scan Date: ' + scanTime,
      'File: ' + file.name,
      'File Size: ' +
        (
          file.size /
          1024 /
          1024
        ).toFixed(2) +
        ' MB',

      'SHA256: ' +
        (fileHash ?? 'Unavailable'),

      '',

      'ML CLASSIFICATION',
      '-----------------',

      'Model: ' +
        mlResult.model,

      'Features: ' +
        mlResult.features,

      'Prediction: ' +
        mlResult.prediction,

      'ML Confidence: ' +
        (
          mlResult.confidence *
          100
        ).toFixed(2) +
        '%',

      'Average Confidence: ' +
        (
          mlResult.average_confidence *
          100
        ).toFixed(2) +
        '%',

      '',

      'FLOW ANALYSIS',
      '-------------',

      'Total Flows: ' +
        mlResult.total_flows,

      'Normal Flows: ' +
        mlResult.normal_flows,

      'Attack Flows: ' +
        mlResult.attack_flows,

      'Attack Rate: ' +
        mlResult.attack_percentage.toFixed(
          2
        ) +
        '%',

      '',

      'DETECTED ATTACK FLOWS',
      '---------------------',

      ...(attackRows.length > 0
        ? attackRows.map(
            row =>
              'Flow #' +
              (row.row_index + 1) +
              ' | Attack | Confidence: ' +
              (
                row.confidence *
                100
              ).toFixed(2) +
              '%'
          )
        : [
            'No attack flows detected.'
          ]),

      '',

      'THREAT ASSESSMENT',
      '-----------------',

      'Threat Score: ' +
        (threatScore ?? 0) +
        '/100',

      'Severity: ' +
        severityLevel,

      'Threat Category: ' +
        threatCategory,

      '',

      'RECOMMENDED ACTIONS',
      '-------------------',

      ...(isAttack
        ? [
            '1. Investigate the affected network flows and identify the originating host.',
            '2. Review the ' +
              mlResult.attack_flows +
              ' flow(s) classified as attacks.',
            '3. Review related traffic and security logs for additional suspicious activity.',
            '4. Apply appropriate network containment if the activity is confirmed malicious.',
            '5. Continue monitoring the affected host and related network activity.'
          ]
        : [
            '1. No attack flows were detected across ' +
              mlResult.total_flows +
              ' analyzed flow(s).',
            '2. Continue normal security monitoring.',
            '3. Review surrounding traffic if additional context is required.'
          ]),

      '',

      'MODEL LIMITATIONS',
      '-----------------',

      'The Random Forest model classifies network-flow records as Attack or Normal.',

      'The current model does not extract IP addresses, domains, hashes, or other IOCs.',

      'The current model does not identify specific MITRE ATT&CK techniques.',

      '',

      'Generated by CyberSense'
    ].join('\n');

    const blob = new Blob(
      [report],
      {
        type: 'text/plain;charset=utf-8'
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement('a');

    const baseName =
      file.name.replace(
        /\.csv$/i,
        ''
      );

    link.href = url;

    link.download =
      baseName +
      '_CyberSense_Report.txt';

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    showToast(
      'Security analysis report downloaded.',
      'success'
    );
  };

  // ============================================================
  // UI
  // ============================================================

  const steps = [
    {
      name: 'Artifact Upload & SHA-256 Hash',
      p: uploadProgress,
      idx: 0
    },
    {
      name: 'CSV Structure & Feature Validation',
      p: validationProgress,
      idx: 1
    },
    {
      name: 'Network Flow Preparation',
      p: preparationProgress,
      idx: 2
    },
    {
      name: 'Random Forest Batch Classification',
      p: classificationProgress,
      idx: 3
    }
  ];

  const overallProgress =
    Math.round(
      (
        uploadProgress +
        validationProgress +
        preparationProgress +
        classificationProgress
      ) / 4
    );

  const detectedAttackRows =
    rowPredictions.filter(
      row => row.label === 1
    );

  return (
    <PageContainer className="p-4 md:p-6 max-w-[1400px] flex flex-col justify-start mx-auto space-y-6">

      {/* HEADER */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">

        <div>

          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">

            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <ScanSearch className="w-6 h-6" />
            </div>

            Security Artifact Scanner

          </h1>

          <p className="text-xs text-slate-400 mt-1">
            Upload a CSV network-flow security artifact for automated Random Forest classification.
          </p>

        </div>

        <div className="flex items-center gap-2">

          <span className="flex h-2.5 w-2.5 relative">

            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />

            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />

          </span>

          <span className="text-xs font-mono font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md">
            ML Telemetry: Online
          </span>

        </div>

      </div>

      {/* MAIN CARD */}

      <div className="w-full">

        <Card className="border border-white/10 bg-slate-950/80 backdrop-blur-xl shadow-2xl rounded-2xl overflow-hidden">

          <CardHeader className="bg-slate-900/40 border-b border-white/10 p-5 md:p-6">

            <div className="flex justify-between items-center">

              <CardTitle className="text-base md:text-lg font-bold text-white flex items-center gap-2.5">

                <CloudUpload className="w-5 h-5 text-blue-400" />

                Security Artifact Scanner

              </CardTitle>

              {file && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetScan}
                  className="text-xs text-slate-400 hover:text-white hover:bg-white/5 h-8 px-3 rounded-lg border border-white/10"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Scan New File
                </Button>
              )}

            </div>

          </CardHeader>

          <CardContent className="p-6 md:p-10 flex flex-col items-center justify-center">

            {/* ==================================================
                IDLE
            ================================================== */}

            {scanState === 'idle' && (

              <div className="w-full space-y-6 flex flex-col items-center">

                <div
                  className={cn(
                    'w-full border-2 border-dashed rounded-3xl p-10 md:p-14 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 relative group bg-slate-900/30 min-h-[420px]',
                    dragActive
                      ? 'border-blue-500 bg-blue-500/10 shadow-[0_0_40px_rgba(59,130,246,0.25)] scale-[1.01]'
                      : 'border-white/15 hover:border-blue-500/50 hover:bg-slate-900/70 shadow-[0_0_20px_rgba(59,130,246,0.05)]'
                  )}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                >

                  <motion.div
                    whileHover={{
                      scale: 1.06
                    }}
                    whileTap={{
                      scale: 0.95
                    }}
                    className="w-28 h-28 rounded-3xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(59,130,246,0.2)] group-hover:border-blue-500/50 transition-all duration-300"
                  >
                    <CloudUpload className="w-14 h-14 text-blue-400" />
                  </motion.div>

                  <h3 className="text-xl md:text-2xl font-bold text-white mb-2 tracking-tight">
                    Drag & Drop CSV network-flow artifact
                  </h3>

                  <p className="text-sm text-slate-300 max-w-xl mx-auto mb-6 leading-relaxed">
                    Upload a CSV containing the 103 network-flow features required by the CyberSense Random Forest model. All flow records will be analyzed.
                  </p>

                  <div className="flex flex-wrap justify-center items-center gap-2 mb-4">

                    {SUPPORTED_FORMATS.map(
                      fmt => (
                        <span
                          key={fmt}
                          className="px-3 py-1 rounded-md bg-slate-900 border border-white/10 text-xs font-mono font-bold text-slate-200"
                        >
                          {fmt}
                        </span>
                      )
                    )}

                  </div>

                  <span className="text-xs font-medium text-slate-400">

                    Maximum File Size:

                    <strong className="text-slate-200 font-semibold ml-1">
                      20 MB
                    </strong>

                  </span>

                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept=".csv,text/csv"
                    onChange={handleChange}
                  />

                </div>

                {file && (

                  <motion.div
                    initial={{
                      opacity: 0,
                      y: 10
                    }}
                    animate={{
                      opacity: 1,
                      y: 0
                    }}
                    className="w-full p-4 rounded-2xl bg-slate-900/80 border border-blue-500/30 flex items-center justify-between gap-4 shadow-lg"
                  >

                    <div className="flex items-center gap-3.5 overflow-hidden">

                      <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                        <FileCode className="w-6 h-6" />
                      </div>

                      <div className="truncate">

                        <h4 className="text-sm font-bold text-white truncate">
                          {file.name}
                        </h4>

                        <p className="text-xs font-mono text-slate-400">
                          {(file.size / 1024 / 1024).toFixed(2)}
                          {' MB • '}
                          Ready for ML analysis
                        </p>

                      </div>

                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={resetScan}
                      className="text-slate-400 hover:text-red-400 hover:bg-white/5 h-8 w-8 rounded-lg shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>

                  </motion.div>

                )}

                {mlError && (

                  <div className="w-full p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-300">

                    <strong className="block mb-1">
                      Scan Error
                    </strong>

                    {mlError}

                  </div>

                )}

                <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">

                  <Button
                    onClick={() =>
                      fileInputRef.current?.click()
                    }
                    className="w-full sm:w-1/2 h-13 md:h-14 rounded-xl font-bold text-sm bg-slate-900 border border-white/15 hover:bg-slate-800 text-slate-200 transition-all shadow-md"
                  >
                    Choose CSV File
                  </Button>

                  <Button
                    onClick={
                      startScanningProcess
                    }
                    disabled={!file}
                    className="w-full sm:w-1/2 h-13 md:h-14 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-lg shadow-blue-600/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <Cpu className="w-5 h-5 text-blue-200" />
                    Start ML Scan
                  </Button>

                </div>

              </div>

            )}

            {/* ==================================================
                SCANNING
            ================================================== */}

            {scanState === 'scanning' &&
              file && (

                <div className="w-full space-y-8 py-6">

                  <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-900/60 border border-white/10">

                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                      <FileCode className="w-7 h-7" />
                    </div>

                    <div className="flex-1 min-w-0">

                      <h4 className="text-base font-bold text-white truncate">
                        {file.name}
                      </h4>

                      <p className="text-xs font-mono text-slate-400">
                        {(file.size / 1024 / 1024).toFixed(2)}
                        {' MB • '}
                        Analyzing network flows
                      </p>

                    </div>

                  </div>

                  <div className="space-y-6">

                    <div className="flex items-center justify-between text-sm font-semibold text-slate-200">

                      <span className="flex items-center gap-2.5">

                        <Cpu className="w-5 h-5 text-blue-400 animate-spin" />

                        Random Forest ML Analysis

                      </span>

                      <span className="font-mono text-base text-blue-400 font-bold">
                        {overallProgress}%
                      </span>

                    </div>

                    <div className="space-y-4">

                      {steps.map(
                        step => (

                          <div
                            key={step.name}
                            className="space-y-2"
                          >

                            <div className="flex justify-between text-xs">

                              <span
                                className={cn(
                                  'font-medium transition-colors',
                                  step.p === 100
                                    ? 'text-emerald-400 flex items-center gap-1.5 font-bold'
                                    : activeStep ===
                                        step.idx
                                      ? 'text-blue-400 font-bold'
                                      : 'text-slate-500'
                                )}
                              >

                                {step.p === 100 && (
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                )}

                                {step.name}

                              </span>

                              <span className="font-mono text-slate-300 font-semibold">
                                {step.p}%
                              </span>

                            </div>

                            <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-white/10">

                              <motion.div
                                className={cn(
                                  'h-full rounded-full transition-all duration-200',
                                  step.p === 100
                                    ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.6)]'
                                    : 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.6)]'
                                )}
                                style={{
                                  width:
                                    step.p + '%'
                                }}
                              />

                            </div>

                          </div>

                        )
                      )}

                    </div>

                    {mlError && (
                      <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-300">
                        {mlError}
                      </div>
                    )}

                  </div>

                </div>

              )}

            {/* ==================================================
                REPORT
            ================================================== */}

            {scanState === 'complete' &&
              file &&
              mlResult && (

                <motion.div
                  initial={{
                    opacity: 0,
                    y: 10
                  }}
                  animate={{
                    opacity: 1,
                    y: 0
                  }}
                  transition={{
                    duration: 0.3
                  }}
                  className="w-full space-y-6"
                >

                  {/* SUMMARY */}

                  <div
                    className={cn(
                      'flex flex-col sm:flex-row sm:items-center justify-between p-5 rounded-2xl gap-4',
                      isAttack
                        ? 'bg-red-950/20 border border-red-500/30'
                        : 'bg-emerald-950/20 border border-emerald-500/30'
                    )}
                  >

                    <div className="flex items-center gap-3.5">

                      <div
                        className={cn(
                          'p-3 rounded-xl border shrink-0',
                          isAttack
                            ? 'bg-red-500/20 border-red-500/30 text-red-400'
                            : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                        )}
                      >
                        <ShieldAlert className="w-7 h-7" />
                      </div>

                      <div>

                        <div className="flex items-center gap-2.5 flex-wrap">

                          <h4 className="text-base font-bold text-white truncate max-w-[260px] sm:max-w-md">
                            {file.name}
                          </h4>

                          <span
                            className={cn(
                              'px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider rounded uppercase',
                              isAttack
                                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            )}
                          >
                            {isAttack
                              ? 'MALICIOUS THREAT DETECTED'
                              : 'NO THREAT DETECTED'}
                          </span>

                        </div>

                        <p className="text-xs font-mono text-slate-400 mt-1 break-all">
                          SHA256: {fileHash ?? '—'}
                        </p>

                      </div>

                    </div>

                    <Button
                      onClick={
                        downloadReport
                      }
                      className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold h-10 px-5 rounded-xl shadow-md shadow-blue-600/20 shrink-0"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download Report
                    </Button>

                  </div>

                  {/* FLOW STATISTICS */}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5">

                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                        Total Flows
                      </span>

                      <div className="text-2xl font-black text-white font-mono mt-1">
                        {mlResult.total_flows.toLocaleString()}
                      </div>

                      <span className="text-[10px] text-slate-400">
                        Records analyzed
                      </span>

                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5">

                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                        Attack Flows
                      </span>

                      <div className="text-2xl font-black text-red-400 font-mono mt-1">
                        {mlResult.attack_flows.toLocaleString()}
                      </div>

                      <span className="text-[10px] text-slate-400">
                        Classified as attack
                      </span>

                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5">

                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                        Normal Flows
                      </span>

                      <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                        {mlResult.normal_flows.toLocaleString()}
                      </div>

                      <span className="text-[10px] text-slate-400">
                        Classified as normal
                      </span>

                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5">

                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                        Attack Rate
                      </span>

                      <div className="text-2xl font-black text-orange-400 font-mono mt-1">
                        {mlResult.attack_percentage.toFixed(2)}%
                      </div>

                      <span className="text-[10px] text-slate-400">
                        Of analyzed flows
                      </span>

                    </div>

                  </div>

                  {/* ==================================================
                      DETECTED ATTACK FLOWS
                  ================================================== */}

                  {detectedAttackRows.length > 0 && (

                    <div className="space-y-4">

                      <div className="flex items-center justify-between">

                        <div>

                          <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">

                            <ShieldAlert className="w-4 h-4 text-red-400" />

                            Detected Attack Flows

                          </h5>

                          <p className="text-xs text-slate-500 mt-1">
                            Individual network-flow records classified as attacks by the Random Forest model.
                          </p>

                        </div>

                        <span className="px-2.5 py-1 rounded-md bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-400">
                          {detectedAttackRows.length} detected
                        </span>

                      </div>

                      <div className="overflow-x-auto rounded-xl border border-red-500/20 bg-slate-900/40">

                        <table className="w-full text-sm">

                          <thead>

                            <tr className="border-b border-white/10 bg-slate-900/70">

                              <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Flow #
                              </th>

                              <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Classification
                              </th>

                              <th className="px-4 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Confidence
                              </th>

                            </tr>

                          </thead>

                          <tbody>

                            {detectedAttackRows.map(
                              row => (

                                <tr
                                  key={
                                    row.row_index
                                  }
                                  className="border-b border-white/5 last:border-b-0 hover:bg-red-500/5 transition-colors"
                                >

                                  <td className="px-4 py-3 font-mono text-xs text-slate-300">
                                    {row.row_index + 1}
                                  </td>

                                  <td className="px-4 py-3">

                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-400">

                                      <ShieldAlert className="w-3 h-3" />

                                      Attack

                                    </span>

                                  </td>

                                  <td className="px-4 py-3 font-mono text-xs text-slate-300">
                                    {(row.confidence * 100).toFixed(2)}%
                                  </td>

                                </tr>

                              )
                            )}

                          </tbody>

                        </table>

                      </div>

                    </div>

                  )}

                  {/* THREAT METRICS */}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5">

                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                        Threat Score
                      </span>

                      <div
                        className={cn(
                          'text-2xl font-black font-mono mt-1',
                          isAttack
                            ? 'text-red-400'
                            : 'text-emerald-400'
                        )}
                      >

                        {threatScore ?? 0}

                        <span className="text-xs text-slate-500 font-normal">
                          {' '}/ 100
                        </span>

                      </div>

                      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mt-2">

                        <div
                          className={cn(
                            'h-full',
                            isAttack
                              ? 'bg-red-500'
                              : 'bg-emerald-500'
                          )}
                          style={{
                            width:
                              (threatScore ?? 0) +
                              '%'
                          }}
                        />

                      </div>

                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5">

                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                        Severity Level
                      </span>

                      <div
                        className={cn(
                          'text-base font-black uppercase tracking-wider mt-1',
                          isAttack
                            ? 'text-red-400'
                            : 'text-emerald-400'
                        )}
                      >
                        {severityLevel}
                      </div>

                      <span className="text-[10px] text-slate-400 block mt-1">
                        {isAttack
                          ? 'Investigation and containment recommended'
                          : 'No immediate remediation required'}
                      </span>

                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/60 border border-white/5">

                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                        ML Confidence
                      </span>

                      <div className="text-2xl font-black text-blue-400 font-mono mt-1">
                        {(mlResult.confidence * 100).toFixed(2)}%
                      </div>

                      <span className="text-[10px] text-slate-400 block mt-1">
                        Random Forest confidence
                      </span>

                      <span className="text-[10px] text-slate-500 block mt-1">
                        Average: {(mlResult.average_confidence * 100).toFixed(2)}%
                      </span>

                    </div>

                  </div>

                  {/* CATEGORY */}

                  <div className="p-5 rounded-xl bg-slate-900/60 border border-white/5">

                    <div className="flex items-center gap-2 mb-2">

                      <Layers className="w-4 h-4 text-purple-400" />

                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Threat Category
                      </span>

                    </div>

                    <div className="text-lg font-bold text-purple-300">
                      {threatCategory}
                    </div>

                    <p className="text-xs text-slate-500 mt-1">
                      Random Forest classified {mlResult.attack_flows.toLocaleString()} of {mlResult.total_flows.toLocaleString()} analyzed network flows as attacks.
                    </p>

                  </div>

                  {/* IOC */}

                  <div className="space-y-2.5">

                    <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">

                      <Database className="w-4 h-4 text-blue-400" />

                      Indicators of Compromise

                    </h5>

                    <div className="p-4 rounded-xl bg-slate-900/50 border border-white/5">

                      <p className="text-sm text-slate-300">
                        IOC extraction is not available for this network-flow classifier. The model classifies flows as Attack or Normal but does not extract IP addresses, domains, URLs, file hashes, or other IOC values.
                      </p>

                    </div>

                  </div>

                  {/* MITRE */}

                  <div className="space-y-2.5">

                    <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">

                      <Layers className="w-4 h-4 text-purple-400" />

                      MITRE ATT&CK Techniques

                    </h5>

                    <div className="p-4 rounded-xl bg-slate-900/50 border border-white/5">

                      <div className="flex items-center gap-2">

                        <Layers className="w-4 h-4 text-slate-500" />

                        <span className="text-sm font-medium text-slate-300">

                          {isAttack
                            ? 'Attack classification was detected, but specific MITRE ATT&CK technique mapping is not available from the current Random Forest model.'
                            : 'No MITRE ATT&CK techniques mapped.'}

                        </span>

                      </div>

                      <p className="text-xs text-slate-500 mt-2">
                        The current Random Forest model classifies network traffic as Attack or Normal. It does not identify specific MITRE ATT&CK techniques.
                      </p>

                    </div>

                  </div>

                  {/* RECOMMENDED ACTIONS */}

                  <div className="space-y-2.5 pt-2 border-t border-white/5">

                    <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">

                      <ShieldCheck className="w-4 h-4 text-emerald-400" />

                      Recommended Actions

                    </h5>

                    <ul className="space-y-2">

                      {(isAttack
                        ? [
                            'Investigate the affected network flows and identify the originating host.',

                            'Review the ' +
                              mlResult.attack_flows.toLocaleString() +
                              ' flow(s) classified as attacks.',

                            'Review related traffic and security logs for additional suspicious activity.',

                            'Apply appropriate network containment if the activity is confirmed malicious.',

                            'Continue monitoring the affected host and related network activity.'
                          ]
                        : [
                            'No attack flows were detected across ' +
                              mlResult.total_flows.toLocaleString() +
                              ' analyzed flow(s).',

                            'Continue normal security monitoring.',

                            'Review surrounding traffic if additional context is required.'
                          ]
                      ).map(
                        (act, i) => (

                          <li
                            key={i}
                            className="flex items-start gap-2.5 text-xs text-slate-300"
                          >

                            <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                              {i + 1}
                            </div>

                            <span className="leading-relaxed">
                              {act}
                            </span>

                          </li>

                        )
                      )}

                    </ul>

                  </div>

                </motion.div>

              )}

          </CardContent>

        </Card>

      </div>

    </PageContainer>
  );
}