$ErrorActionPreference = "Stop"

$root = (Get-Location).Path
$out = Join-Path $root "ml\research_outputs\CyberSense_Methodology_Corrected.docx"
$fig = Join-Path $root "ml\research_figures"

if (Test-Path $out) {
    throw "Output already exists. No file was overwritten."
}

$required = @(
    "$root\ml\feature_group_results_attack_corrected.csv",
    "$root\ml\heldout_subset_validation_corrected.csv",
    "$root\ml\research_outputs\CYBERSENSE_RESEARCH_EXPERIMENT_LOG.md",
    "$fig\figure1_timing_ablation.png",
    "$fig\figure2_feature_importance.png",
    "$fig\figure3_confusion_matrix.png"
)
foreach ($f in $required) {
    if (!(Test-Path $f)) { throw "Missing required file $f" }
}

$word = $null
$doc = $null
$saved = $false

try {
    $word = New-Object -ComObject Word.Application
    $word.Visible = $true
    $word.DisplayAlerts = 0
    $doc = $word.Documents.Add()
    $sel = $word.Selection

    $doc.PageSetup.TopMargin = 54
    $doc.PageSetup.BottomMargin = 54
    $doc.PageSetup.LeftMargin = 60
    $doc.PageSetup.RightMargin = 60
    $doc.Styles.Item("Normal").Font.Name = "Calibri"
    $doc.Styles.Item("Normal").Font.Size = 10

    function Add-Text([string]$text, [string]$style = "Normal") {
        $script:sel.Style = $style
        $script:sel.TypeText($text)
        $script:sel.TypeParagraph()
    }

    function Add-Figure([string]$path, [string]$caption) {
        $script:sel.TypeParagraph()
        $pic = $script:sel.InlineShapes.AddPicture($path, $false, $true)
        $pic.LockAspectRatio = -1
        if ($pic.Width -gt 430) { $pic.Width = 430 }
        $script:sel.TypeParagraph()
        Add-Text $caption "Caption"
        $script:sel.TypeParagraph()
    }

    Add-Text "CyberSense — Corrected Methodology and Experimental Results" "Title"
    Add-Text "This document summarizes the completed dataset evaluation and preliminary Risk-Fusion experiments using existing corrected results. The submitted literature review and source methodology are not modified."
    
    Add-Text "1. Research Objective" "Heading 1"
    Add-Text "The study examines whether contextual security evidence can support risk prioritization beyond machine-learning detection scores. It also evaluates whether apparently strong intrusion-detection results remain reliable after removing potentially shortcut-prone timing features."

    Add-Text "2. Dataset and Preprocessing" "Heading 1"
    Add-Text "The experiments use the MU-IoT dataset. The available local CSV subsets contain approximately 8.71 million rows and 106 columns. The target label is mapped as label 0 = Attack and label 1 = Normal. The evaluated input set contains 103 features, including four timing-related features. Evaluation uses sampled data and a held-out subset; it should not be interpreted as validation on independently collected real-world traffic."

    Add-Text "3. Experimental Design" "Heading 1"
    Add-Text "Three feature settings were compared — all 103 features, timing-only features, and 99 features after excluding the timing variables. A separate held-out evaluation trained on samples from Subsets 0, 1, and 2 and tested on Subset 3. Existing corrected CSV results and saved figures were reused; expensive scans and model training were not rerun."

    Add-Text "4. Feature Ablation Results" "Heading 1"
    Add-Text "On the 50,000-row feature-group evaluation, the full 103-feature model and the timing-only model both achieved 1.0000 for accuracy, attack precision, attack recall, F1, and ROC-AUC. After excluding timing features, accuracy was 0.98934, attack precision 0.99916, recall 0.99000, F1 0.99456, and ROC-AUC 0.99445. The reduced model produced 492 false negatives and 41 false positives."
    Add-Figure (Join-Path $fig "figure1_timing_ablation.png") "Figure 1. Comparison of model performance with and without timing features."

    Add-Text "5. Held-Out Subset Validation" "Heading 1"
    Add-Text "Training used 75,000 sampled rows from Subsets 0, 1, and 2, and testing used 50,000 rows from Subset 3. The full-feature model achieved perfect sampled metrics. Without timing features, accuracy was 0.98944, attack precision 0.99899, recall 0.99026, F1 0.99461, ROC-AUC 0.99411, and average precision 0.99987. On unmatched feature vectors, accuracy was approximately 0.98895. These results remain dataset-specific."
    Add-Figure (Join-Path $fig "figure3_confusion_matrix.png") "Figure 2. Confusion matrix from the saved evaluation."

    Add-Text "6. Timing Shortcut and Feature Importance" "Heading 1"
    Add-Text "FPT and SIT are identical in the inspected data, as are LPT and STT. Their sampled ranges strongly separate the target classes, and timing-only features achieve perfect scores. This indicates a serious potential dataset shortcut. It does not by itself prove intentional leakage or explain how the dataset was collected. Feature importance was recalculated without timing variables; the leading features included HL_Mode, DACount, PLM, FBPP, and FH_M. Impurity-based importance indicates model reliance, not causation."
    Add-Figure (Join-Path $fig "figure2_feature_importance.png") "Figure 3. Feature importance after timing variables were excluded."

    Add-Text "7. Risk-Fusion Method" "Heading 1"
    Add-Text "Risk-Fusion combines model attack probability (P), normalized vulnerability severity (V), threat-intelligence score (T), and normalized asset criticality (A). The provisional score is 100 × (0.40P + 0.25V + 0.20T + 0.15A). Asset levels are normalized from low at 0.25 to critical at 1.0. The weights are assumed design choices, not empirically optimized values. When context is missing, available components are renormalized and the result remains provisional."

    Add-Text "8. Synthetic Risk-Fusion Pilot" "Heading 1"
    Add-Text "The synthetic pilot used 1,200 alerts, 70 assets, 110 CTI rows, and 220 synthetic feedback records. Average precision and ROC-AUC were 0.7176 and 0.6498 for ML-only, compared with 0.7630 and 0.6980 for full fusion. Precision at 25 increased from 0.7455 to 0.8545. However, bootstrap confidence intervals for the AP and ROC-AUC differences included zero, so improvement is not established. Synthetic labels and feedback are not independent ground truth."
    Add-Text "In a separate 50-case single-reviewer pilot, priority correlation increased from 0.5095 to 0.7404, while NDCG@13 changed from 0.8316 to 0.8184. Both approaches identified 8 of 17 urgent cases in the top 13. This does not show improved urgent-case detection."

    Add-Text "9. Limitations and Future Work" "Heading 1"
    Add-Text "The evaluations use sampled data from one dataset. Timing shortcuts may inflate scores, and held-out subsets do not replace independently collected traffic. Risk-Fusion labels, context, and feedback are synthetic; weights are assumed, and the confidence intervals do not establish improvement. Future work should use independent traffic and alert labels, compare appropriate baselines, test feature ablations, and conduct blinded reviews with multiple analysts, agreement analysis, and uncertainty estimates."

    Add-Text "10. Conclusion" "Heading 1"
    Add-Text "The experiments show that timing features can produce perfect sampled classification scores. Excluding them reduces accuracy to approximately 98.9% while retaining a high attack F1-score, highlighting the importance of checking dataset shortcuts. Risk-Fusion shows promising synthetic pilot metrics but requires independent validation before any real-world effectiveness claim."

    Add-Text "Reproducibility Note" "Heading 1"
    Add-Text "This document uses existing corrected experiment CSVs, the research experiment log, and three saved figures. The original CyberSense_Methodology_Updated.docx and submitted literature review were not modified."

    $doc.SaveAs2($out, 12)
    $saved = $true
    Write-Output "SUCCESS — corrected methodology document saved"
    Write-Output $out
}
finally {
    if ($doc -ne $null) {
        if (!$saved) { $doc.Close(0) } else { $doc.Close() }
        [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($doc)
    }
    if ($word -ne $null) {
        $word.Quit()
        [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word)
    }
}
