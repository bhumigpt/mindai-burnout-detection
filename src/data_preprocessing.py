import pandas as pd

# Load dataset
df = pd.read_csv("data/genz_mental_wellness_synthetic_dataset.csv")

# Select important features
df = df[[
    'Age',
    'Study_Work_Hours_per_Day',
    'Daily_Sleep_Hours',
    'Exercise_Frequency_per_Week',
    'Anxiety_Score',
    'Overthinking_Score',
    'Emotional_Fatigue_Score',
    'Motivation_Level',
    'Wellbeing_Index',
    'Burnout_Risk'
]]

print("Selected Data:\n", df.head())
# Feature Engineering

# Mental pressure
df['mental_pressure'] = (
    df['Anxiety_Score'] + 
    df['Overthinking_Score'] + 
    df['Emotional_Fatigue_Score']
) / 3

# Lifestyle balance
df['lifestyle_balance'] = (
    df['Daily_Sleep_Hours'] + 
    df['Exercise_Frequency_per_Week']
) / 2

# Work stress ratio
df['work_stress'] = df['Study_Work_Hours_per_Day'] / (df['Daily_Sleep_Hours'] + 1)

print("\nAfter Feature Engineering:\n", df.head())
df.to_csv("data/cleaned_dataset.csv", index=False)
print("\nCleaned dataset saved!")