import os, zipfile, struct, zlib
from xml.sax.saxutils import escape

root = os.getcwd()
out_dir = os.path.join(root, "ml", "research_outputs")
fig_dir = os.path.join(root, "ml", "research_figures")
out = os.path.join(out_dir, "CyberSense_Methodology_Corrected.docx")

if os.path.exists(out):
    raise SystemExit("Output already exists; refusing to overwrite it.")

def para(text, style="Normal"):
    return f'<w:p><w:pPr><w:pStyle w:val="{style}"/></w:pPr><w:r><w:t xml:space="preserve">{escape(text)}</w:t></w:r></w:p>'

def image_paragraph(rid, width=5800000, height=3200000):
    return (
      '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">'
      f'<wp:extent cx="{width}" cy="{height}"/><wp:docPr id="{rid[3:]}" name="Research Figure"/>'
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
      f'<pic:pic><pic:nvPicPr><pic:cNvPr id="{rid[3:]}" name="Figure"/><pic:cNvPicPr/></pic:nvPicPr>'
      f'<pic:blipFill><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
      f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{width}" cy="{height}"/></a:xfrm>'
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>'
      '</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
    )

sections = [
("CyberSense — Corrected Methodology and Experimental Results", "Title"),
("This document summarizes the completed dataset evaluation and preliminary Risk-Fusion experiments using existing corrected results. The submitted literature review and source methodology remain unchanged.", "Normal"),
("1. Research Objective", "Heading1"),
("This study examines whether contextual security evidence can support risk prioritization beyond machine-learning detection scores. It also checks whether strong intrusion-detection results remain reliable after removing potentially shortcut-prone timing features.", "Normal"),
("2. Dataset and Preprocessing", "Heading1"),
("The experiments use the MU-IoT dataset. The local CSV subsets contain approximately 8.71 million rows and 106 columns. The target mapping is label 0 = Attack and label 1 = Normal. The evaluated input set contains 103 features, including four timing-related features. Results are based on sampled evaluations and do not represent independently collected real-world traffic.", "Normal"),
("3. Experimental Design", "Heading1"),
("Three feature settings were compared — all 103 features, timing-only features, and 99 features after excluding timing variables. A separate held-out evaluation trained on samples from Subsets 0, 1, and 2 and tested on Subset 3. Existing corrected results and saved figures were reused; expensive scans and model training were not rerun.", "Normal"),
("4. Feature Ablation Results", "Heading1"),
("In the 50,000-row feature-group evaluation, both the full-feature model and the timing-only model achieved 1.0000 for accuracy, attack precision, recall, F1, and ROC-AUC. After timing features were excluded, accuracy was 0.98934, precision 0.99916, recall 0.99000, F1 0.99456, and ROC-AUC 0.99445. The reduced model produced 492 false negatives and 41 false positives.", "Normal"),
("Figure 1. Timing-feature ablation", "Caption"),
("5. Held-Out Subset Validation", "Heading1"),
("Training used 75,000 sampled rows from Subsets 0, 1, and 2, and testing used 50,000 rows from Subset 3. The full-feature model achieved perfect sampled metrics. Without timing features, accuracy was 0.98944, precision 0.99899, recall 0.99026, F1 0.99461, ROC-AUC 0.99411, and average precision 0.99987. On unmatched feature vectors, accuracy was approximately 0.98895. These results remain dataset-specific.", "Normal"),
("Figure 2. Confusion matrix from saved evaluation", "Caption"),
("6. Timing Shortcut and Feature Importance", "Heading1"),
("FPT and SIT are identical in the inspected data, as are LPT and STT. Their sampled ranges strongly separate the target classes, and timing-only features achieve perfect scores. This indicates a serious potential dataset shortcut, but does not prove intentional leakage. Feature importance was recalculated without timing variables. Leading features included HL_Mode, DACount, PLM, FBPP, and FH_M. Impurity-based importance shows model reliance, not causation.", "Normal"),
("Figure 3. Feature importance without timing variables", "Caption"),
("7. Risk-Fusion Method", "Heading1"),
("Risk-Fusion combines model attack probability (P), normalized vulnerability severity (V), threat-intelligence score (T), and normalized asset criticality (A). The provisional score is 100 × (0.40P + 0.25V + 0.20T + 0.15A). Asset levels range from low at 0.25 to critical at 1.0. The weights are assumed design choices, not empirically optimized values. Missing context is renormalized and the score remains provisional.", "Normal"),
("8. Synthetic Risk-Fusion Pilot", "Heading1"),
("The synthetic pilot used 1,200 alerts, 70 assets, 110 CTI rows, and 220 synthetic feedback records. ML-only average precision and ROC-AUC were 0.7176 and 0.6498, compared with 0.7630 and 0.6980 for full fusion. Precision at 25 increased from 0.7455 to 0.8545. However, bootstrap confidence intervals for the AP and ROC-AUC differences included zero, so improvement is not established. Synthetic labels and feedback are not independent ground truth.", "Normal"),
("In a separate 50-case, single-reviewer pilot, priority correlation increased from 0.5095 to 0.7404, while NDCG@13 changed from 0.8316 to 0.8184. Both approaches identified 8 of 17 urgent cases in the top 13. This does not demonstrate improved urgent-case detection.", "Normal"),
("9. Limitations and Future Work", "Heading1"),
("The evaluations use sampled data from one dataset. Timing shortcuts may inflate scores, and held-out subsets do not replace independently collected traffic. Risk-Fusion labels, context, and feedback are synthetic; weights are assumed, and confidence intervals do not establish improvement. Future work should use independent traffic and alert labels, suitable baselines, feature ablations, blinded multi-analyst reviews, agreement analysis, and uncertainty estimates.", "Normal"),
("10. Conclusion", "Heading1"),
("Timing features can produce perfect sampled classification scores. Excluding them reduces accuracy to approximately 98.9% while retaining a high attack F1-score, highlighting the importance of checking dataset shortcuts. Risk-Fusion shows preliminary synthetic results but requires independent validation before any real-world effectiveness claim.", "Normal"),
("Reproducibility Note", "Heading1"),
("This document uses existing corrected experiment CSVs, the research experiment log, and three saved figures. The original CyberSense_Methodology_Updated.docx and submitted literature review were not modified.", "Normal"),
]

# Basic DOCX package assembled without third-party modules
rels = []
body = []
media = []
image_map = [
    ("figure1_timing_ablation.png", "rId1"),
    ("figure3_confusion_matrix.png", "rId2"),
    ("figure2_feature_importance.png", "rId3"),
]
image_by_caption = {
    "Figure 1. Timing-feature ablation": "rId1",
    "Figure 2. Confusion matrix from saved evaluation": "rId2",
    "Figure 3. Feature importance without timing variables": "rId3",
}
for text, style in sections:
    body.append(para(text, style))
    if text in image_by_caption:
        body.append(image_paragraph(image_by_caption[text]))

for filename, rid in image_map:
    path = os.path.join(fig_dir, filename)
    if not os.path.exists(path):
        raise SystemExit("Missing image: " + path)
    media.append((filename, open(path, "rb").read()))
    rels.append(f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/{filename}"/>')

document_xml = (
'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '
'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'
'<w:body>' + ''.join(body) +
'<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="850" w:right="900" w:bottom="850" w:left="900" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr>'
'</w:body></w:document>'
)
styles = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:rPr><w:i/><w:sz w:val="18"/></w:rPr></w:style>
</w:styles>'''
content_types = ['<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
'<Default Extension="xml" ContentType="application/xml"/>',
'<Default Extension="png" ContentType="image/png"/>',
'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
'<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>']
root_rels = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>'''
doc_rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
+ ''.join(rels) +
'<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
'</Relationships>')
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("[Content_Types].xml", '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' + ''.join(content_types) + '</Types>')
    z.writestr("_rels/.rels", root_rels)
    z.writestr("word/document.xml", document_xml)
    z.writestr("word/styles.xml", styles)
    z.writestr("word/_rels/document.xml.rels", doc_rels)
    for filename, data in media:
        z.writestr("word/media/" + filename, data)

with zipfile.ZipFile(out, "r") as z:
    bad = z.testzip()
    if bad:
        raise SystemExit("DOCX validation failed at " + bad)
print("SUCCESS:", out)
print("Size:", os.path.getsize(out), "bytes")
