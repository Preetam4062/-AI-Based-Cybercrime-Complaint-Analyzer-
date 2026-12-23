
$ErrorActionPreference = "Stop"

$root = "C:\Users\abhis\.gemini\antigravity\scratch\cybersense"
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
    if (!(Test-Path $f)) { throw "Missing file $f" }
}

$word = $null
$doc = $null

try {
    $word = New-Object -ComObject Word.Application
    $word.Visible = $false
    $word.DisplayAlerts = 0
    $doc = $word.Documents.Add()
    $sel = $word.Selection

    $doc.PageSetup.TopMargin = 54
    $doc.PageSetup.BottomMargin = 54
    $doc.PageSetup.LeftMargin = 60
    $doc.PageSetup.RightMargin = 60
    $doc.Styles.Item("Normal").Font.Name = "Calibri"
    $doc.Styles.Item("Normal").Font.Size = 10

    function P([string]$text, [string]$style = "Normal") {
        $script:sel.EndKey(6) | Out-Null
        $script:sel.Style = $style
        $script:sel.TypeText($text)
        $script:sel.TypeParagraph()
    }

    function T($headers, $rows) {
        $script:sel.EndKey(6) | Out-Null
        $t = $script:doc.Tables.Add(
            $script:sel.Range, $rows.Count + 1, $headers.Count
        )
        $t.Borders.Enable = 1
        $t.Range.Font.Name = "Calibri"
        $t.Range.Font.Size = 9
        $t.Rows.Item(1).Range.Bold = 1

        for ($c = 0; $c -lt $headers.Count; $c++) {
            $t.Cell(1, $c + 1).Range.Text = [string]$headers[$c]
        }
        for ($r = 0; $r -lt $rows.Count; $r++) {
            for ($c = 0; $c -lt $headers.Count; $c++) {
                $t.Cell($r + 2, $c + 1).Range.Text = [string]$rows[$r][$c]
            }
        }
        $script:sel.EndKey(6) | Out-Null
        $script:sel.TypeParagraph()
    }

    function F([string]$path, [string]$caption) {
        P $caption
        $script:sel.EndKey(6) | Out-Null
        $pic = $script:sel.InlineShapes.AddPicture($path, $false, $true)
        $pic.LockAspectRatio = -1
        if ($pic.Width -gt 440) { $pic.Width = 440 }
        $script:sel.EndKey(6) | Out-Null
        $script:sel.TypeParagraph()
    }

    P "CyberSense" "Title"
    P "Corrected Research Methodology and Experimental Results" "Subtitle"
    P "IoT Intrusion Detection and Contextual Risk Prioritization"

    P "1. Research Objective" "Heading 1"
    P "This study evaluates machine-learning-based IoT attack detection and separately examines contextual Risk-Fusion for security alert prioritization. It investigates whether high classification scores remain reliable when potentially misleading timing features are removed."

    P "2. Dataset and Experimental Method" "Heading 1"
    P "The experiments use the MU-IoT dataset. The corrected target mapping is label 0 = Attack and label 1 = Normal. Target and other label fields are excluded from model inputs."
    P "The feature-group experiment compares all 103 input features, four timing features alone, and 99 features after timing-feature removal. The saved Random Forest configuration uses 50 trees, maximum depth 20, and balanced class weights."
    P "A separate evaluation trains on samples from Subsets 0, 1, and 2 and tests on 50,000 sampled rows from Subset 3. Results are taken from saved CSV files; models were not retrained for this document."

    P "3. Evaluation Metrics" "Heading 1"
    P "Metrics include accuracy, attack precision, attack recall, attack F1-score, ROC-AUC, and average precision. Balanced accuracy is also reported for held-out-subset evaluation."

    P "4. Feature-Group Results" "Heading 1"
    T @("Experiment","Features","Accuracy","Attack precision","Attack recall","Attack F1","ROC-AUC") @(
        @("All features","103","100.000%","100.000%","100.000%","100.000%","1.0000"),
        @("Without timing features","99","98.934%","99.916%","99.000%","99.456%","0.99445"),
        @("Timing features only","4","100.000%","100.000%","100.000%","100.000%","1.0000")
    )

    P "On the 50,000-row held-out Subset 3 test, the model without timing features achieved 98.944% accuracy, 99.899% attack precision, 99.026% recall, 99.461% F1, and 0.99411 ROC-AUC. Average precision was 0.99987 and balanced accuracy was 0.96514."
    P "The unmatched-feature-vector evaluation contained 13,939 rows and achieved 98.895% accuracy and 99.426% attack F1. Removing exact matching vectors does not prove that the records came from independent sessions or captures."

    P "5. Timing-Feature Investigation" "Heading 1"
    P "The four timing features alone achieved perfect scores in the sampled evaluation. First-packet time and session-initiation time were identical, as were last-packet time and session-termination time. The sampled timing ranges separated the classes."
    P "This raises concern that the model may exploit capture-period or dataset-specific shortcuts rather than learning attack patterns that generalize. The available evidence does not establish why this separation occurred. Perfect scores are not proof of real-world detection performance."
    F "$fig\figure1_timing_ablation.png" "Figure 1. Performance with all features, timing features only, and timing features removed."

    P "6. Feature Importance" "Heading 1"
    P "The leading non-timing features included HL_Mode, DACount, PLM, FBPP, FH_M, HL_mean, FAPS, TCPWS_Sum, FEntropy, and RTT. These are impurity-based importance values and do not establish causation or guarantee performance on other datasets."
    F "$fig\figure2_feature_importance.png" "Figure 2. Random Forest feature importance after timing-feature removal."
    F "$fig\figure3_confusion_matrix.png" "Figure 3. Saved confusion matrix from the research experiments."

    P "7. Contextual Risk-Fusion Prototype" "Heading 1"
    P "Risk-Fusion is a separate prototype that combines model attack probability, vulnerability severity, threat-intelligence context, and asset criticality using assumed weights."
    P "Risk Score = 100 × (0.40P + 0.25V + 0.20T + 0.15A)"
    P "P is model attack probability, V is normalized vulnerability severity, T is a threat-intelligence score, and A is normalized asset criticality. When context is missing, available weights are renormalized and the score is marked provisional. The weights have not been established as optimal."

    P "8. Synthetic Risk-Fusion Pilot" "Heading 1"
    P "The synthetic pilot used 1,200 alerts, 70 assets, threat-intelligence records, and synthetic analyst feedback. Results represent a constructed dataset, not a live security operations centre."
    T @("Method","Average precision","ROC-AUC","Precision@25","Recall@25") @(
        @("ML-only","0.7176","0.6498","0.7455","0.3203"),
        @("ML + CTI","0.7412","0.6748","0.8000","0.3438"),
        @("ML + asset","0.7485","0.6748","0.7818","0.3359"),
        @("Full Risk-Fusion","0.7630","0.6980","0.8545","0.3672")
    )
    P "The paired bootstrap interval for the average-precision difference between full fusion and ML-only was -0.0042 to 0.0981. The ROC-AUC difference interval was -0.0033 to 0.1016. Both include zero, so the pilot does not establish a reliable improvement."
    P "In a separate 50-case, single-reviewer AI-assisted pilot, priority correlation increased from 0.5095 to 0.7404, while NDCG@13 changed from 0.8316 to 0.8184. Both approaches identified 8 of 17 urgent cases in the top 13. This is preliminary evidence, not independent ground truth or proof of improved urgent-case detection."

    P "9. Limitations and Future Work" "Heading 1"
    P "The classification results come from sampled evaluations of one dataset. Timing shortcuts may inflate scores, and a held-out subset does not represent independently collected real-world traffic. Feature importance is model-specific. Risk-Fusion labels and feedback are synthetic, weights are assumed, and confidence intervals include no improvement."
    P "Future work should use independently collected network traffic, verify capture-level separation, compare suitable baselines, and test feature ablations. Risk-Fusion requires independently labelled alerts, blinded reviews by multiple reviewers, agreement analysis, and uncertainty evaluation."

    P "10. Conclusion" "Heading 1"
    P "The corrected experiments show that timing features can produce perfect sampled scores. Removing them reduces accuracy to approximately 98.9% while retaining a high attack F1-score. This timing dependence is an important dataset-shortcut warning. The separate synthetic Risk-Fusion pilot is preliminary and requires independent validation before any real-world effectiveness claim."

    P "Reproducibility Note" "Heading 1"
    P "This document uses existing corrected experiment CSVs, the experiment log, and three saved figures. The original methodology document and submitted literature review were not modified."

    $doc.SaveAs2($out, 12)
    $doc.Close()
    $doc = $null
    Write-Output "SUCCESS - corrected document created"
    Write-Output $out
}
finally {
    if ($doc -ne $null) { $doc.Close(0) }
    if ($word -ne $null) {
        $word.Quit()
        [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word)
    }
}
