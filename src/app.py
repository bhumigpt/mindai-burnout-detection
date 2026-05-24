from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import pandas as pd
import tensorflow as tf
import joblib

app = Flask(__name__)
CORS(app)

# Load model & scaler
model = tf.keras.models.load_model("models/ann_model.keras")
scaler = joblib.load("models/scaler.pkl")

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

@app.route("/")
def home():
    return "API running ✅"

@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json(force=True)

        # Convert inputs
        age = float(data.get("age", 0))
        sleep = float(data.get("sleep", 0))
        work = float(data.get("work", 0))
        anxiety = float(data.get("anxiety", 0))
        fatigue = float(data.get("fatigue", 0))

        # Feature engineering
        input_data = {
            'Age': age,
            'Study_Work_Hours_per_Day': work,
            'Daily_Sleep_Hours': sleep,
            'Exercise_Frequency_per_Week': 3,
            'Anxiety_Score': anxiety,
            'Overthinking_Score': anxiety,
            'Emotional_Fatigue_Score': fatigue,
            'Motivation_Level': 5,
            'Wellbeing_Index': 5,
            'mental_pressure': anxiety * 0.7 + work * 0.3,
            'lifestyle_balance': sleep - (work * 0.5),
            'work_stress': work / 10
        }

        df = pd.DataFrame([input_data])
        df = df[FEATURE_COLUMNS]

        # Apply scaling
        df_scaled = scaler.transform(df)

        # Predict
        prediction = model.predict(df_scaled, verbose=0)
        burnout = int(np.argmax(prediction))

        print("\nINPUT:", df)
        print("PRED:", prediction)

        return jsonify({
            "burnout_level": burnout,
            "raw_prediction": prediction.tolist()
        })

    except Exception as e:
        return jsonify({"error": str(e)})

if __name__ == "__main__":
    app.run(debug=True, port=5001)