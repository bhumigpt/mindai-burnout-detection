def generate_plan(burnout_level, sleep, work_hours, anxiety, fatigue):
    
    plan = []
    reasons = []

    # -------------------------
    # BASE PLAN (BY BURNOUT)
    # -------------------------

    if burnout_level == 2:
        plan.extend([
            "Morning: 10 min Anulom Vilom (balance nervous system)",
            "Afternoon: 5 min deep breathing break",
            "Evening: 15–20 min Mindfulness Meditation",
            "Yoga: Balasana + Shavasana (stress relief)"
        ])
        reasons.append("High burnout detected → body and mind need recovery")

    elif burnout_level == 1:
        plan.extend([
            "Morning: 5–7 min Pranayama",
            "Yoga: Surya Namaskar (5–8 rounds)",
            "Evening: 10 min Meditation"
        ])
        reasons.append("Moderate stress observed → need balance")

    else:
        plan.extend([
            "Maintain routine",
            "Light Yoga or Walking 20 min"
        ])
        reasons.append("Low burnout → maintain healthy habits")

    # -------------------------
    # SLEEP LOGIC
    # -------------------------

    if sleep < 6:
        plan.append("Sleep early + avoid screens before bed")
        plan.append("Target: 7–8 hrs sleep")
        reasons.append("Low sleep → directly linked to high stress & burnout")

    elif sleep > 10:
        plan.append("Avoid oversleeping → maintain 7–9 hrs balance")
        reasons.append("Too much sleep may indicate fatigue imbalance")

    # -------------------------
    # WORK LOAD LOGIC
    # -------------------------

    if work_hours > 8:
        plan.append("Follow Pomodoro (25 min work + 5 min break)")
        plan.append("Avoid continuous long working hours")
        reasons.append("Long working hours → mental fatigue & burnout")

    elif work_hours < 3:
        plan.append("Increase productive engagement gradually")
        reasons.append("Very low work hours → may affect motivation")

    # -------------------------
    # ANXIETY LOGIC
    # -------------------------

    if anxiety >= 7:
        plan.append("Practice mindfulness meditation daily")
        plan.append("Try journaling thoughts before sleep")
        reasons.append("High anxiety detected → calming practices needed")

    elif anxiety >= 4:
        plan.append("Do deep breathing (5 min twice daily)")
        reasons.append("Moderate anxiety → breathing helps stabilize mind")

    # -------------------------
    # FATIGUE LOGIC
    # -------------------------

    if fatigue >= 6:
        plan.append("Take short breaks every 2 hours")
        plan.append("Include light stretching or yoga")
        reasons.append("High fatigue → body recovery needed")

    elif fatigue >= 3:
        plan.append("Maintain energy with balanced routine")
        reasons.append("Moderate fatigue observed")

    # -------------------------
    # REMOVE DUPLICATES
    # -------------------------

    plan = list(set(plan))
    reasons = list(set(reasons))

    return plan, reasons


# -------------------------
# TEST (optional)
# -------------------------
if __name__ == "__main__":
    plan, reasons = generate_plan(2, 5, 10, 8, 7)

    print("\nPlan:")
    for p in plan:
        print("-", p)

    print("\nReasons:")
    for r in reasons:
        print("-", r)