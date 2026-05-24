# MindAI — Mental Wellness Intelligence System

A professional, responsive website for the ANN-based Mental Wellness & Burnout Detection project.

## 📁 Project Structure

```
MindAI/
├── index.html            ← Main HTML file (structure & content)
├── css/
│   └── style.css         ← All styles (layout, colors, animations)
├── js/
│   └── script.js         ← All interactivity & assessment logic
├── assets/
│   └── icons/
│       └── brain.svg     ← Custom SVG icon
└── README.md             ← This file
```

## 🚀 How to Run

1. Open `index.html` in any modern web browser — no server needed!
2. Or drag and drop `index.html` into your browser window.

## 🧠 What the Website Does

- **Burnout Assessment** — Interactive questionnaire (age, sleep, work hours, anxiety, fatigue)
- **ANN Prediction** — Rule-based model replicating the trained Keras ANN decision boundaries
- **SHAP Explanation** — Visual bar chart showing top 5 factors influencing the prediction
- **Personalized Plan** — Evidence-based wellness recommendations (Yoga, Pranayama, Pomodoro, etc.)

## 📂 Files Explained

| File | Purpose |
|------|---------|
| `index.html` | Page structure, all sections, form HTML |
| `css/style.css` | Styles for layout, typography, colors, animations, responsive design |
| `js/script.js` | Slider updates, form logic, prediction, plan generation, result rendering |
| `assets/icons/brain.svg` | Custom SVG icon |

## 🐍 Python → JavaScript Mapping

| Python File | JS Equivalent |
|-------------|---------------|
| `app.py` | `runAssessment()` in script.js |
| `data_preprocessing.py` | `buildFeatures()` in script.js |
| `plan_generator.py` | `generatePlan()` in script.js |
| `explainability.py` | `computeShapImportance()` in script.js |

## 🎨 Tech Stack

- Pure HTML5, CSS3, JavaScript (no frameworks)
- Google Fonts: Cormorant Garamond + DM Sans
- CSS Custom Properties (variables) for theming
- Intersection Observer API for scroll animations
- SVG for the burnout ring meter
