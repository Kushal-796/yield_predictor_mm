from flask import Flask, request, jsonify, make_response
import json
import os
# Import your core logic from the weather_service script
from weather_service import get_processed_weather_features 

app = Flask(__name__)
# Use a wildcard (*) for the origin in development to ensure connectivity
CORS_ORIGIN = '*' 

# --- MANUAL CORS IMPLEMENTATION (Rectified) ---

# 1. Handle Pre-flight OPTIONS requests separately (required for POST requests)
@app.route('/api/weather-features', methods=['OPTIONS'])
def handle_options():
    response = make_response()
    response.headers.add("Access-Control-Allow-Origin", CORS_ORIGIN)
    response.headers.add("Access-Control-Allow-Headers", "Content-Type, Authorization")
    response.headers.add("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
    response.headers.add("Access-Control-Max-Age", "86400") # Cache preflight for 24 hours
    return response, 200

# 2. Add CORS headers to all successful responses
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = CORS_ORIGIN
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS'
    return response

# --- MAIN API ENDPOINT ---

@app.route('/api/weather-features', methods=['POST'])
def weather_features_endpoint():
    """
    API endpoint that accepts Lat/Lon/Dates and returns processed weather features.
    """
    try:
        data = request.get_json()
        
        latitude = data.get('latitude')
        longitude = data.get('longitude')
        start_date_str = data.get('start_date')
        end_date_str = data.get('end_date')

        if not all([latitude, longitude, start_date_str, end_date_str]):
            return jsonify({'error': 'Missing required location or date parameters.'}), 400

        # Call the core processing logic from weather_service.py
        json_output = get_processed_weather_features(
            latitude=latitude,
            longitude=longitude,
            start_date_str=start_date_str,
            end_date_str=end_date_str
        )

        if json_output is None:
            # Covers errors like NASA API failure (handled in weather_service)
            return jsonify({'error': 'Failed to retrieve or process weather data from NASA API. Check Flask terminal for specific error details.'}), 503

        # Return the data to the frontend
        return json.loads(json_output), 200

    except Exception as e:
        print(f"Server error during processing: {e}")
        return jsonify({'error': f'Internal Server Error: {str(e)}'}), 500


if __name__ == '__main__':
    # CRITICAL: Use host='0.0.0.0' to ensure Flask is accessible from localhost:3000
    app.run(debug=True, host='0.0.0.0', port=5000) 
