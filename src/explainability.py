import shap
import joblib
import numpy as np
import pandas as pd
from tensorflow.keras.models import load_model

# -------------------------
# LOAD TRAINED MODEL
# -------------------------

model = load_model("models/ann_model.keras")
scaler = joblib.load("models/scaler.pkl")

# -------------------------
# FEATURE COLUMNS (MUST MATCH TRAINING)
# -------------------------

FEATURE_COLUMNS = [
    'Age', 'Gender', 'Country', 'Student_Working_Status',
    'Daily_Social_Media_Hours', 'Screen_Time_Hours',
    'Night_Scrolling_Frequency', 'Online_Gaming_Hours',
    'Content_Type_Preference', 'Exercise_Frequency_per_Week',
    'Daily_Sleep_Hours', 'Caffeine_Intake_Cups',
    'Study_Work_Hours_per_Day', 'Overthinking_Score',
    'Anxiety_Score', 'Mood_Stability_Score',
    'Social_Comparison_Index', 'Sleep_Quality_Score',
    'Motivation_Level', 'Emotional_Fatigue_Score',
    'Wellbeing_Index'
]

# -------------------------
# SAMPLE INPUT (same as app)
# -------------------------

sample = {
    'Age': 22,
    'Gender': 1,
    'Country': 1,
    'Student_Working_Status': 1,
    'Daily_Social_Media_Hours': 2,
    'Screen_Time_Hours': 5,
    'Night_Scrolling_Frequency': 2,
    'Online_Gaming_Hours': 1,
    'Content_Type_Preference': 1,
    'Exercise_Frequency_per_Week': 3,
    'Daily_Sleep_Hours': 5,
    'Caffeine_Intake_Cups': 2,
    'Study_Work_Hours_per_Day': 10,
    'Overthinking_Score': 8,
    'Anxiety_Score': 8,
    'Mood_Stability_Score': 5,
    'Social_Comparison_Index': 5,
    'Sleep_Quality_Score': 5,
    'Motivation_Level': 5,
    'Emotional_Fatigue_Score': 7,
    'Wellbeing_Index': 5
}

df = pd.DataFrame([sample])
df = df[FEATURE_COLUMNS]

# Scale
scaled = scaler.transform(df)

# -------------------------
# SHAP EXPLAINER (FAST + CORRECT)
# -------------------------

explainer = shap.Explainer(model, scaled)
shap_values = explainer(scaled)

# -------------------------
# FEATURE IMPORTANCE
# -------------------------

importance = np.abs(shap_values.values).mean(axis=0)

feature_importance = sorted(
    zip(FEATURE_COLUMNS, importance),
    key=lambda x: x[1],
    reverse=True
)

print("\n🔍 Top features affecting burnout prediction:\n")

for f, val in feature_importance[:5]:
    print(f"{f} → {val:.4f}")

# -------------------------
# OPTIONAL PLOT
# -------------------------

import matplotlib.pyplot as plt

shap.plots.bar(shap_values)
plt.show()