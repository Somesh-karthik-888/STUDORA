import numpy as np
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler
from typing import Dict, Any, List

# Synthetic Demonstration Dataset for Initial KNN Recommender
# Features: [sleep_hours, stress_level, energy_level, available_hours, task_difficulty, completion_rate]
# Targets: [focus_duration_mins, break_duration_mins, intervals_count]
#
# NOTE: This is a synthetic demonstration dataset designed to reflect educational psychology 
# principles for academic planning until sufficient personal user history is recorded.
SYNTHETIC_TRAINING_DATA = [
    # Low sleep, high stress -> Short 20-25m focus, 15m break, 2-3 intervals
    {"features": [4.5, 9, 2, 2.0, 7, 0.40], "targets": [20, 15, 2]},
    {"features": [5.0, 8, 3, 3.0, 8, 0.45], "targets": [25, 15, 2]},
    {"features": [5.2, 7, 4, 2.5, 6, 0.50], "targets": [25, 12, 3]},
    {"features": [4.0, 8, 3, 2.0, 5, 0.35], "targets": [20, 15, 2]},
    {"features": [5.5, 8, 3, 3.5, 7, 0.48], "targets": [25, 15, 3]},

    # Balanced wellbeing -> 30-40m focus, 10m break, 3-4 intervals
    {"features": [6.5, 5, 6, 4.0, 5, 0.70], "targets": [35, 10, 4]},
    {"features": [7.0, 4, 7, 3.5, 6, 0.75], "targets": [40, 10, 3]},
    {"features": [6.8, 6, 5, 4.5, 7, 0.65], "targets": [30, 10, 4]},
    {"features": [7.2, 5, 6, 5.0, 6, 0.72], "targets": [35, 10, 4]},
    {"features": [6.0, 5, 6, 3.0, 5, 0.68], "targets": [30, 10, 3]},

    # Energised, high sleep, low stress -> 45-55m focus, 8-10m break, 4-5 intervals
    {"features": [8.0, 2, 9, 5.0, 7, 0.90], "targets": [50, 10, 4]},
    {"features": [8.5, 3, 8, 6.0, 8, 0.88], "targets": [45, 10, 5]},
    {"features": [7.8, 2, 9, 4.5, 8, 0.92], "targets": [50, 8, 4]},
    {"features": [8.2, 1, 9, 5.5, 6, 0.95], "targets": [55, 10, 4]},
    {"features": [7.5, 3, 8, 4.0, 7, 0.85], "targets": [45, 10, 4]},
]

class KNNStudyRecommender:
    """
    K-Nearest Neighbors Recommender.
    Matches current student state with similar study patterns to recommend:
    - Optimal study session duration
    - Recommended restorative break duration
    - Recommended focus interval repetitions
    """
    def __init__(self, k_neighbors: int = 3):
        self.k = k_neighbors
        self.scaler = StandardScaler()
        self.model = NearestNeighbors(n_neighbors=self.k, metric='euclidean')
        self._is_trained = False
        self.targets = []
        self._initialize_model()

    def _initialize_model(self):
        """Fit the KNN model using the demonstration baseline dataset."""
        X = [item["features"] for item in SYNTHETIC_TRAINING_DATA]
        Y = [item["targets"] for item in SYNTHETIC_TRAINING_DATA]
        self.targets = np.array(Y)
        X_scaled = self.scaler.fit_transform(X)
        self.model.fit(X_scaled)
        self._is_trained = True

    def recommend(
        self,
        sleep_hours: float,
        stress_level: int,
        energy_level: int,
        available_hours: float,
        task_difficulty: int = 5,
        historical_completion_rate: float = 0.75
    ) -> Dict[str, Any]:
        """
        Runs KNN prediction for given wellbeing and workload parameters.
        Returns recommended session length, break length, and intervals.
        """
        try:
            # Feature vector: [sleep, stress, energy, available_hours, difficulty, completion_rate]
            raw_features = np.array([[
                float(sleep_hours),
                float(stress_level),
                float(energy_level),
                float(available_hours),
                float(task_difficulty),
                float(historical_completion_rate)
            ]])
            
            scaled_features = self.scaler.transform(raw_features)
            distances, indices = self.model.kneighbors(scaled_features)
            
            # Weighted average based on inverse distances
            weights = 1.0 / (distances[0] + 1e-5)
            weights /= weights.sum()

            matched_targets = self.targets[indices[0]]
            avg_targets = np.average(matched_targets, axis=0, weights=weights)

            # Round to practical intervals (e.g. 5 min steps)
            focus_duration = int(round(avg_targets[0] / 5.0) * 5)
            break_duration = int(round(avg_targets[1] / 5.0) * 5)
            focus_intervals = max(1, int(round(avg_targets[2])))

            # Clamp to safe reasonable boundaries
            focus_duration = max(20, min(60, focus_duration))
            break_duration = max(5, min(20, break_duration))

            # Explain recommendation
            if stress_level >= 7 or sleep_hours < 6.0:
                state_str = "STRAINED"
                explanation = (
                    f"KNN matched {self.k} similar patterns with elevated stress/reduced rest. "
                    f"Recommending shorter {focus_duration}m sessions with {break_duration}m breaks "
                    f"to prevent cognitive exhaustion."
                )
            elif energy_level >= 8 and sleep_hours >= 7.5 and stress_level <= 4:
                state_str = "ENERGISED"
                explanation = (
                    f"KNN matched high-vitality patterns. Recommending extended {focus_duration}m deep work "
                    f"sessions across {focus_intervals} intervals for maximum retention."
                )
            else:
                state_str = "BALANCED"
                explanation = (
                    f"KNN identified balanced study conditions. Recommending structured {focus_duration}m "
                    f"sessions with {break_duration}m refreshing intervals."
                )

            return {
                "recommended_focus_duration": focus_duration,
                "recommended_break_duration": break_duration,
                "focus_intervals_count": focus_intervals,
                "wellbeing_state": state_str,
                "model_type": f"KNN (k={self.k}, synthetic demo dataset)",
                "nearest_neighbors_count": self.k,
                "explanation": explanation
            }
        except Exception as e:
            # Reliable fallback heuristic if any numerical edge case occurs
            return {
                "recommended_focus_duration": 25,
                "recommended_break_duration": 5,
                "focus_intervals_count": 3,
                "wellbeing_state": "BALANCED",
                "model_type": "Fallback Standard Pomodoro",
                "nearest_neighbors_count": 0,
                "explanation": f"Fallback rule applied: Standard 25/5 Pomodoro interval ({str(e)})."
            }

knn_recommender = KNNStudyRecommender()
