import pandas as pd
import numpy as np
import os

# Load dataset
df = pd.read_csv("data/cleaned_dataset.csv")
# ================================
# FIX LABELS (VERY IMPORTANT)
# ================================
def create_label(row):
    score = 0

    # Anxiety (strong weight)
    if row['Anxiety_Score'] >= 7:
        score += 3
    elif row['Anxiety_Score'] >= 4:
        score += 2

    # Fatigue (strong weight)
    if row['Emotional_Fatigue_Score'] >= 5:
        score += 3
    elif row['Emotional_Fatigue_Score'] >= 3:
        score += 2

    # Work hours
    work = row['Study_Work_Hours_per_Day']
    if work >= 10:
        score += 3
    elif work >= 8:
        score += 2
    elif work >= 6:
        score += 1

    # Sleep (inverse effect)
    sleep = row['Daily_Sleep_Hours']
    if sleep < 5:
        score += 3
    elif sleep < 7:
        score += 2
    elif sleep < 8:
        score += 1

    # FINAL CLASSIFICATION (UPDATED)
    if score >= 7:
        return 2   # High
    elif score >= 4:
        return 1   # Medium
    else:
        return 0   # Low
    score = 0

    # Anxiety
    if row['Anxiety_Score'] >= 7:
        score += 2
    elif row['Anxiety_Score'] >= 4:
        score += 1

    # Fatigue
    if row['Emotional_Fatigue_Score'] >= 4:
        score += 2
    elif row['Emotional_Fatigue_Score'] >= 2:
        score += 1

    # Work hours
    work = row['Study_Work_Hours_per_Day']
    if work >= 10:
        score += 2
    elif work >= 8:
        score += 1

    # Sleep
    sleep = row['Daily_Sleep_Hours']
    if sleep < 5:
        score += 2
    elif sleep < 7:
        score += 1

    # Final classification
    if score >= 6:
        return 2   # High
    elif score >= 3:
        return 1   # Medium
    else:
        return 0   # Low

df['Burnout_Risk'] = df.apply(create_label, axis=1)
# Feature engineering
df['mental_pressure'] = df['Anxiety_Score'] * 0.7 + df['Study_Work_Hours_per_Day'] * 0.3
df['lifestyle_balance'] = df['Daily_Sleep_Hours'] - (df['Study_Work_Hours_per_Day'] * 0.5)
df['work_stress'] = df['Study_Work_Hours_per_Day'] / 10

FEATURE_COLUMNS = [
    'Age',
    'Study_Work_Hours_per_Day',
    'Daily_Sleep_Hours',
    'Exercise_Frequency_per_Week',
    'Anxiety_Score',
    'Overthinking_Score',
    'Emotional_Fatigue_Score',
    'Motivation_Level',
    'Wellbeing_Index',
    'mental_pressure',
    'lifestyle_balance',
    'work_stress'
]

# Encode target
from sklearn.preprocessing import LabelEncoder
le = LabelEncoder()
df['Burnout_Risk'] = le.fit_transform(df['Burnout_Risk'])

print("\nClass Distribution:\n", df['Burnout_Risk'].value_counts())

# Features & target
X = df[FEATURE_COLUMNS]
y = df['Burnout_Risk']

# Scaling
from sklearn.preprocessing import StandardScaler
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# Split
from sklearn.model_selection import train_test_split
X_train, X_test, y_train, y_test = train_test_split(
    X_scaled, y, test_size=0.2, random_state=42
)

# Class weights (IMPORTANT)
from sklearn.utils.class_weight import compute_class_weight
class_weights = compute_class_weight(
    class_weight='balanced',
    classes=np.unique(y_train),
    y=y_train
)
class_weights_dict = dict(enumerate(class_weights))

# Model
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout, Input

model = Sequential([
    Input(shape=(X_train.shape[1],)),
    Dense(64, activation='relu'),
    Dropout(0.3),
    Dense(32, activation='relu'),
    Dropout(0.2),
    Dense(16, activation='relu'),
    Dense(3, activation='softmax')
])

model.compile(optimizer='adam',
              loss='sparse_categorical_crossentropy',
              metrics=['accuracy'])

# Train
# ================================

from tensorflow.keras.callbacks import EarlyStopping

early_stop = EarlyStopping(
    patience=5,
    restore_best_weights=True
)

history = model.fit(
    X_train, y_train,
    epochs=80,
    batch_size=16,
    validation_data=(X_test, y_test),
    class_weight=class_weights_dict,
    callbacks=[early_stop]
)
# Save
import joblib
os.makedirs("models", exist_ok=True)
joblib.dump(scaler, "models/scaler.pkl")
model.save("models/ann_model.keras")

print("✅ Model trained & saved")