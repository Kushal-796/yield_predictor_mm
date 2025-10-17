import pandas as pd
import numpy as np
import requests
import os
import json 
from datetime import datetime
from satellite_service import fetch_and_process_satellite_features 

# --- Configuration & Secrets ---
BASE_URL = 'https://power.larc.nasa.gov/api/temporal/daily/point'
NASA_API_KEY = os.getenv('NASA_API_KEY', '') 
GDD_BASE_TEMP = 10 

# --- CORE FUNCTION: API CALL ---
def fetch_weather_data(latitude, longitude, start_date_str, end_date_str):
    """
    Fetches daily agroclimatology data from NASA POWER API.
    Uses JSON format for reliable parsing.
    """
    PARAMETERS = 'ALLSKY_SFC_SW_DWN,T2M_MIN,T2M_MAX'
    
    params = {
        'start': start_date_str,
        'end': end_date_str,
        'latitude': latitude,
        'longitude': longitude,
        'community': 'ag',
        'parameters': PARAMETERS,
        'format': 'JSON', 
        'units': 'metric',
        'user': 'ag_predictor_app',
        'time-standard': 'lst'
    }

    print(f"-> Fetching data for Lat: {latitude}, Lon: {longitude}...")
    
    try:
        response = requests.get(BASE_URL, params=params)
        response.raise_for_status() 
        data = response.json()
        
        if 'messages' in data and data['messages']:
            # This handles NASA API specific errors (e.g., bad coordinates)
            print("🔴 NASA POWER API Error:", data['messages'])
            return pd.DataFrame()

        raw_data = data['properties']['parameter']
        
        # Data Cleaning and Formatting
        df = pd.DataFrame(raw_data).T
        df.index = pd.to_datetime(df.index, format='%Y%m%d')
        df.index.name = 'Date'
        
        df = df.replace(-999.0, np.nan).apply(pd.to_numeric, errors='coerce')
        
        df = df.rename(columns={
            'ALLSKY_SFC_SW_DWN': 'Solar_Radiation_MJm2day', 
            'T2M_MIN': 'Temp_Min_C',
            'T2M_MAX': 'Temp_Max_C'
        })
        return df

    except requests.exceptions.RequestException as e:
        print(f"❌ Network/API Request Error during NASA call: {e}")
        return pd.DataFrame()

# --- FEATURE ENGINEERING ---
def calculate_gdd(df, temp_base):
    """Calculates Growing Degree Days (GDD) and Cumulative GDD."""
    if 'Temp_Min_C' not in df.columns or 'Temp_Max_C' not in df.columns:
        return df

    T_max = df['Temp_Max_C']
    T_min = df['Temp_Min_C']
    
    T_avg = (T_max + T_min) / 2
    
    df['GDD_Daily'] = T_avg - temp_base
    df['GDD_Daily'] = df['GDD_Daily'].clip(lower=0) 
    
    df['GDD_Cumulative'] = df['GDD_Daily'].cumsum()
    
    return df

# --- MAIN ENTRY POINT (Simulating Django/Streamlit call) ---
def get_processed_weather_features(latitude, longitude, start_date_str, end_date_str):
    """
    Orchestrates data fetching, feature engineering, and feature fusion.
    """
    
    try:
        # 1. Fetch Weather Features
        weather_df = fetch_weather_data(latitude, longitude, start_date_str, end_date_str)
        if weather_df.empty:
            raise Exception("Weather data fetching failed.")
        
        features_df = calculate_gdd(weather_df.copy(), GDD_BASE_TEMP)
        
        # 2. Fetch Satellite Feature (Using the END DATE as the single observation time)
        print(f"-> Fetching Satellite Feature for end date: {end_date_str}")
        satellite_data = fetch_and_process_satellite_features(end_date_str)
        
        # 3. Feature Fusion: Merge the single NDVI value into the final data structure
        final_features = features_df[['Temp_Min_C', 'Temp_Max_C', 'GDD_Cumulative', 'Solar_Radiation_MJm2day']].copy()

        # Add the NDVI column. Since NDVI is a single snapshot, we'll append it
        # as a final feature alongside the time series data. 
        if satellite_data and 'mean_ndvi' in satellite_data:
            mean_ndvi_value = satellite_data['mean_ndvi']
            # Repeat the single NDVI value for every date in the time series for simpler modeling
            final_features['Mean_NDVI_Snapshot'] = mean_ndvi_value
        else:
            final_features['Mean_NDVI_Snapshot'] = np.nan
        
        # Return features as a JSON string for the React frontend to consume
        return final_features.to_json(orient='split', date_format='iso')
    
    except Exception as e:
        raise e
# --- Script Execution ---
if __name__ == '__main__':
    # --- SIMULATED USER INPUT (from React) ---
    USER_LATITUDE = 17.54      
    USER_LONGITUDE = 78.39     
    USER_START_DATE = '20240101'
    USER_END_DATE = '20241231' 

    json_output = get_processed_weather_features(
        latitude=USER_LATITUDE, 
        longitude=USER_LONGITUDE, 
        start_date_str=USER_START_DATE, 
        end_date_str=USER_END_DATE
    )
    
    if json_output:
        print("\n✅ Successfully generated weather features (Sample of JSON output):")
        data = json.loads(json_output)
        print(f"  Columns: {data['columns']}")
        print(f"  First 3 Data Points:\n{data['data'][:3]}")
    else:
        print("Script failed to generate weather features.")
