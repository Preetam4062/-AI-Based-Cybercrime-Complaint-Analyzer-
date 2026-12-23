# AI-Improved SOC Practical Lab

This package contains a defensive student lab based on the paper's AI-integrated SOC workflow.

## Files

- `AI_SOC_Practical_Guide.docx`: instructor/student guide.
- `AI_SOC_Lab_Notebook.ipynb`: main Jupyter notebook.
- `lab_ai_soc_dataset_module.py`: reusable dataset and SOC workflow module.
- `datasets/soc_alerts.csv`: synthetic labeled SOC alerts.
- `datasets/assets.csv`: synthetic asset inventory.
- `datasets/cti_indicators.csv`: synthetic CTI indicators.
- `datasets/analyst_feedback.csv`: synthetic analyst feedback.
- `requirements.txt`: Python packages.

## Run

```bash
pip install -r requirements.txt
jupyter notebook AI_Improved_SOC_Lab_Notebook.ipynb
```

The lab is defensive and uses only synthetic data. Do not connect it to live SOC systems.
