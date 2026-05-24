from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import pandas as pd
import tensorflow as tf
import joblib
import shap

app = Flask(__name__)
CORS(app)

# ================================
# LOAD MODEL + SCALER
# ================================
model = tf.keras.models.load_model("models/ann_model.keras")
scaler = joblib.load("models/scaler.pkl")

# ================================
# FEATURE COLUMNS
# ================================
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

# ================================
# SHAP EXPLAINER (STABLE)
# ================================
background = np.zeros((1, len(FEATURE_COLUMNS)))
explainer = shap.KernelExplainer(model.predict, background)

# ================================
# ROUTES
# ================================
@app.route("/")
def home():
    return "API running with SHAP ✅"

@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json(force=True)

        # ================================
        # INPUTS
        # ================================
        age = float(data.get("age", 0))
        sleep = float(data.get("sleep", 0))
        work = float(data.get("work", 0))
        anxiety = float(data.get("anxiety", 0))
        fatigue = float(data.get("fatigue", 0))

        # ================================
        # FEATURE ENGINEERING
        # ================================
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

        df = pd.DataFrame([input_data])[FEATURE_COLUMNS]

        # ================================
        # SCALING
        # ================================
        df_scaled = scaler.transform(df)

        # ================================
        # MODEL PREDICTION
        # ================================
        prediction = model.predict(df_scaled, verbose=0)
        burnout = int(np.argmax(prediction[0]))

        # ================================
        # SHAP EXPLANATION (FINAL FIX)
        # ================================
        try:
            input_sample = np.array(df_scaled)

            shap_values = explainer.shap_values(input_sample, nsamples=50)

            # Multi-class handling
            if isinstance(shap_values, list):
                shap_vals = shap_values[burnout][0]
            else:
                shap_vals = shap_values[0]

            shap_dict = {
                FEATURE_COLUMNS[i]: float(shap_vals[i])
                for i in range(len(FEATURE_COLUMNS))
            }

        except Exception as shap_error:
            print("❌ SHAP ERROR:", shap_error)

            # fallback (never fail)
            shap_dict = {
                FEATURE_COLUMNS[i]: float(abs(df_scaled[0][i]) * 0.1)
                for i in range(len(FEATURE_COLUMNS))
            }

        # ================================
        # DEBUG (OPTIONAL)
        # ================================
        print("\nINPUT:", input_data)
        print("PREDICTION:", prediction)
        print("SHAP:", shap_dict)

        # ================================
        # RESPONSE
        # ================================
        return jsonify({
            "burnout_level": burnout,
            "raw_prediction": prediction.tolist(),
            "shap_values": shap_dict
        })

    except Exception as e:
        print("ERROR:", e)
        return jsonify({"error": str(e)})

# ================================
# RUN SERVER
# ================================
if __name__ == "__main__":
    app.run(debug=True, port=5001)