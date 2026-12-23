import os
import joblib
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# ============================================================
# MODEL
# ============================================================

MODEL_PATH = os.path.join(
    os.path.dirname(__file__),
    "cybersense_model_all.pkl"
)

try:
    model = joblib.load(MODEL_PATH)

    print("===================================")
    print("CyberSense ML Prediction API")
    print("===================================")
    print("Model loaded successfully")
    print("Features: 103")
    print("Model: Random Forest")
    print("===================================")

except Exception as e:
    model = None
    print("MODEL LOAD ERROR:", str(e))


# ============================================================
# FEATURES
# ============================================================

ML_FEATURES = [
    'FPT', 'LPT', 'FD', 'FAMin', 'FAMean', 'FAMax', 'FAStd',
    'FIMean', 'FIMin', 'FIMax', 'FIStd', 'DSCP_C', 'DSCP_M',
    'DSCP_UV', 'DSCP_S', 'ECN_C', 'ECN_M', 'ECN_UV', 'ECN_S',
    'FPC', 'TPackets', 'TBytes', 'SBytes', 'DBytes', 'PLM', 'FI',
    'FIAT', 'BIAT', 'ForwardPC', 'BackwardPC', 'FlowR', 'FlowStd',
    'FlowV', 'FH_M', 'BH_M', 'FAPS', 'BAPS', 'FBPP', 'FFD', 'Proto',
    'SDuration', 'SPC', 'SBCount', 'BytesPS', 'PacketsPS', 'RTT',
    'HL_Sum', 'HL_Mode', 'HL_mean', 'SYN_FC', 'FIN_FC', 'RST_FC',
    'PSH_FC', 'URG_FC', 'ECE_FC', 'CWR_FC', 'TCP_HD', 'RCount',
    'DACount', 'MPackets', 'FThroughput', 'BThroughput', 'FJitter',
    'BJitter', 'FBurst', 'FEntropy', 'PIA_Var', 'PL', 'PEntropy',
    'MP_Count', 'BP_Count', 'MGA_L', 'MGA_UL', 'SIT', 'STT',
    'FIPD_Var', 'BIPD_Var', 'TCPWS_Sum', 'TCPWS_Mean', 'TCPWS_Mode',
    'HTTPRM_L', 'HTTPRM_UL', 'HTTPRM_M', 'HTTPGetC', 'HTTPPutC',
    'HTTPPostC', 'HTTPOptC', 'HTTP_SCL', 'HTTP_SCUL:', 'HTTP_SCM',
    'DNSQTL', 'DNS_QTUL', 'DNS_QTM', 'DNS_RCL', 'DNS_RCUL',
    'DNS_RCM', 'MQTT_MTL', 'MQTT_MTUL', 'MQTT_MTM', 'RTSP_ML',
    'RTSP_MUL', 'RTSP_MM', 'RTSP_SETUPC'
]


# ============================================================
# HEALTH
# ============================================================

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "service": "CyberSense ML Prediction API",
        "status": "online",
        "model_loaded": model is not None,
        "model": "Random Forest",
        "features": len(ML_FEATURES),
        "batch_prediction": True
    })


@app.route("/health", methods=["GET"])
def health():

    return jsonify({
        "status": "healthy" if model is not None else "unhealthy",
        "model_loaded": model is not None,
        "model": "Random Forest",
        "features": len(ML_FEATURES),
        "batch_prediction": True
    })


# ============================================================
# HELPER
# ============================================================

def convert_rows(rows):

    """
    Convert a list of dictionaries into a numerical numpy matrix.
    Missing/non-numeric values are converted to 0.
    """

    matrix = []

    for row in rows:

        values = []

        for feature in ML_FEATURES:

            value = row.get(feature, 0)

            try:

                numeric_value = float(value)

                if np.isfinite(numeric_value):
                    values.append(numeric_value)
                else:
                    values.append(0.0)

            except (TypeError, ValueError):

                values.append(0.0)

        matrix.append(values)

    return np.asarray(matrix, dtype=np.float64)


# ============================================================
# PREDICTION
# ============================================================

@app.route("/predict", methods=["POST"])
def predict():

    if model is None:

        return jsonify({
            "error": "ML model is not loaded."
        }), 503

    try:

        data = request.get_json(silent=True)

        if not data:

            return jsonify({
                "error": "Request body is empty."
            }), 400


        # ====================================================
        # BATCH MODE
        # ====================================================

        if isinstance(data, dict) and "rows" in data:

            rows = data["rows"]

            if not isinstance(rows, list):

                return jsonify({
                    "error": "'rows' must be an array."
                }), 400

            if len(rows) == 0:

                return jsonify({
                    "error": "No rows supplied for prediction."
                }), 400

            if len(rows) > 5000:

                return jsonify({
                    "error": "Maximum 5000 rows per prediction request."
                }), 400


            # ------------------------------------------------
            # CHECK FEATURES
            # ------------------------------------------------

            missing_features = [
                feature
                for feature in ML_FEATURES
                if feature not in rows[0]
            ]

            if missing_features:

                return jsonify({
                    "error": (
                        f"CSV is missing "
                        f"{len(missing_features)} required ML features."
                    ),
                    "missing_features": missing_features
                }), 400


            # ------------------------------------------------
            # CONVERT DATA
            # ------------------------------------------------

            X = convert_rows(rows)


            # ------------------------------------------------
            # PREDICTION
            # ------------------------------------------------

            predictions = model.predict(X)


            # ------------------------------------------------
            # CONFIDENCE
            # ------------------------------------------------

            if hasattr(model, "predict_proba"):

                probabilities = model.predict_proba(X)

                classes = list(model.classes_)

                if 1 in classes:

                    attack_index = classes.index(1)

                    attack_confidences = probabilities[:, attack_index]

                else:

                    attack_confidences = np.zeros(len(rows))

                normal_confidences = 1.0 - attack_confidences

            else:

                attack_confidences = np.array([
                    1.0 if prediction == 1 else 0.0
                    for prediction in predictions
                ])

                normal_confidences = 1.0 - attack_confidences


            predictions = np.asarray(predictions)


            # ------------------------------------------------
            # SUMMARY
            # ------------------------------------------------

            attack_count = int(
                np.sum(predictions == 1)
            )

            normal_count = int(
                np.sum(predictions == 0)
            )

            total_count = len(predictions)


            attack_percentage = (
                attack_count / total_count * 100
                if total_count > 0
                else 0
            )


            overall_prediction = (
                "Attack"
                if attack_count > 0
                else "Normal"
            )


            if overall_prediction == "Attack":

                relevant_confidence = float(
                    np.max(attack_confidences)
                )

            else:

                relevant_confidence = float(
                    np.max(normal_confidences)
                )


            average_confidence = float(
                np.mean(
                    np.maximum(
                        attack_confidences,
                        normal_confidences
                    )
                )
            )


            # =================================================
            # INDIVIDUAL ROW PREDICTIONS
            # =================================================

            row_predictions = []

            for i in range(total_count):

                row_label = int(predictions[i])

                if row_label == 1:

                    row_prediction = "Attack"

                    row_confidence = float(
                        attack_confidences[i]
                    )

                else:

                    row_prediction = "Normal"

                    row_confidence = float(
                        normal_confidences[i]
                    )


                row_predictions.append({

                    "row_index": i,

                    "prediction": row_prediction,

                    "label": row_label,

                    "confidence": round(
                        row_confidence,
                        4
                    )
                })


            # =================================================
            # RESPONSE
            # =================================================

            return jsonify({

                "prediction": overall_prediction,

                "label": (
                    1
                    if overall_prediction == "Attack"
                    else 0
                ),

                "confidence": relevant_confidence,

                "total_flows": total_count,

                "attack_flows": attack_count,

                "normal_flows": normal_count,

                "attack_percentage": round(
                    attack_percentage,
                    2
                ),

                "average_confidence": round(
                    average_confidence,
                    4
                ),

                "model": "Random Forest",

                "features": len(ML_FEATURES),

                "row_predictions": row_predictions
            })


        # ====================================================
        # SINGLE ROW MODE
        # ====================================================

        if not isinstance(data, dict):

            return jsonify({
                "error": "Request must be a JSON object."
            }), 400


        missing_features = [
            feature
            for feature in ML_FEATURES
            if feature not in data
        ]


        if missing_features:

            return jsonify({
                "error": (
                    f"Missing "
                    f"{len(missing_features)} required ML features."
                ),
                "missing_features": missing_features
            }), 400


        X = convert_rows([data])


        prediction = int(
            model.predict(X)[0]
        )


        if hasattr(model, "predict_proba"):

            probabilities = model.predict_proba(X)[0]

            classes = list(model.classes_)

            predicted_index = classes.index(
                prediction
            )

            confidence = float(
                probabilities[predicted_index]
            )

        else:

            confidence = 1.0


        return jsonify({

            "prediction": (
                "Attack"
                if prediction == 1
                else "Normal"
            ),

            "label": prediction,

            "confidence": confidence
        })


    except Exception as e:

        print(
            "[ML ERROR]",
            str(e)
        )

        return jsonify({

            "error": "ML prediction failed.",

            "details": str(e)

        }), 500


# ============================================================
# SERVER
# ============================================================

if __name__ == "__main__":

    print(
        "Server: http://127.0.0.1:5001"
    )

    print(
        "==================================="
    )

    app.run(
        host="127.0.0.1",
        port=5001,
        debug=False
    )