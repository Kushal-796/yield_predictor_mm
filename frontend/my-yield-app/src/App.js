import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, MapPin, Loader, TrendingUp, Sun, Droplet } from 'lucide-react';

// --- Utility Functions ---
const getTodayDateInput = () => new Date().toISOString().split('T')[0];
const getOneYearAgoInput = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().split('T')[0];
};
const formatToAPI = (dateStr) => dateStr.replace(/-/g, '');

// --- Main Application Component ---
const App = () => {
    const initialStartDate = getOneYearAgoInput();
    const initialEndDate = getTodayDateInput();

    // State for Location Input
    const [latitude, setLatitude] = useState('17.54');
    const [longitude, setLongitude] = useState('78.39');
    
    // Date Range is fixed to 1 year ago to today, so it doesn't need input state
    const [startDate] = useState(initialStartDate);
    const [endDate] = useState(initialEndDate);

    // State for Fetching Status and Data
    const [loading, setLoading] = useState(false);
    const [locationLoading, setLocationLoading] = useState(false);
    const [error, setError] = useState('');
    const [weatherData, setWeatherData] = useState(null);

    // NOTE: Update this to match your Flask server address
    const BACKEND_ENDPOINT = 'http://localhost:5000/api/weather-features'; 
    
    // --- Geolocation Handler ---
    const getCurrentLocation = useCallback(() => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser. Using default coordinates.');
            return;
        }

        setLocationLoading(true);
        setError('');

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLatitude(position.coords.latitude.toFixed(4));
                setLongitude(position.coords.longitude.toFixed(4));
                setLocationLoading(false);
            },
            (err) => {
                setError(`Geolocation error: ${err.message}. Using default coordinates.`);
                setLocationLoading(false);
            },
            { enableHighAccuracy: false, timeout: 5000, maximumAge: 0 }
        );
    }, []);

    // --- Data Fetch Handler ---
    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        setLoading(true);
        setError('');
        setWeatherData(null);

        if (isNaN(parseFloat(latitude)) || isNaN(parseFloat(longitude))) {
            setError("Invalid Latitude or Longitude.");
            setLoading(false);
            return;
        }

        const payload = {
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            start_date: formatToAPI(startDate),
            end_date: formatToAPI(endDate),
        };

        try {
            const response = await fetch(BACKEND_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                // Try to get JSON error message from server if available
                let errorText = await response.text();
                try {
                    errorText = JSON.parse(errorText).error || errorText;
                } catch (e) {
                    // Ignore parsing error, use raw text
                }
                throw new Error(`HTTP Error ${response.status}: ${errorText}`);
            }

            const data = await response.json();
            
            // Calculate summary statistics for the cards
            const summary = {
                // GDD is the 3rd element in each data row (index 2)
                gdd: data.data[data.data.length - 1][2].toFixed(2), 
                // Avg Temp: (T_min + T_max) / 2
                avgTemp: (data.data.reduce((sum, row) => sum + (row[0] + row[1]) / 2, 0) / data.data.length).toFixed(1),
                // Avg Solar: 4th element (index 3)
                avgSolar: (data.data.reduce((sum, row) => sum + row[3], 0) / data.data.length).toFixed(1),
            };
            
            setWeatherData({ features: data, summary });

        } catch (e) {
            setError(`Data fetching error: ${e.message}. Ensure the Flask backend is running on port 5000.`);
        } finally {
            setLoading(false);
        }
    };
    
    // Auto-fetch data on mount
    useEffect(() => {
        handleSubmit();
    }, []); 

    // --- Render Functions ---

    const RenderSummaryCard = ({ icon: Icon, title, value, unit }) => (
        <div className="summary-card">
            <div className="flex items-center space-x-3">
                <Icon className="summary-card-icon" />
                <p className="text-sm font-medium text-gray-500">{title}</p>
            </div>
            <div className="text-right">
                <p className="summary-card-value">{value}</p>
                <p className="text-xs text-gray-400">{unit}</p>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-8 font-inter">
            {/* Note: The link to styles.css is now in public/index.html */}
            
            <h1 className="app-header">Crop Yield Feature Generator</h1>
            <div className="max-w-4xl mx-auto">
                
                {/* Status and Error Box */}
                {error && (
                    <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md" role="alert">
                        <p className="font-bold">Error</p>
                        <p>{error}</p>
                    </div>
                )}
                
                {/* Input and Control Panel */}
                <div className="control-panel">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center space-x-2">
                        <MapPin className="w-5 h-5"/>
                        <span>Location & Data Range ({startDate.substring(0,4)} - {endDate.substring(0,4)})</span>
                    </h2>
                    
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {/* Latitude Input */}
                            <div className="col-span-1">
                                <label className="block text-sm font-medium text-gray-700">Latitude</label>
                                <input
                                    type="number"
                                    step="0.0001"
                                    value={latitude}
                                    onChange={(e) => setLatitude(e.target.value)}
                                    required
                                    className="form-input"
                                    disabled={loading}
                                />
                            </div>
                            
                            {/* Longitude Input */}
                            <div className="col-span-1">
                                <label className="block text-sm font-medium text-gray-700">Longitude</label>
                                <input
                                    type="number"
                                    step="0.0001"
                                    value={longitude}
                                    onChange={(e) => setLongitude(e.target.value)}
                                    required
                                    className="form-input"
                                    disabled={loading}
                                />
                            </div>

                            {/* Location Button */}
                            <div className="col-span-1 flex items-end">
                                <button
                                    type="button"
                                    onClick={getCurrentLocation}
                                    className={`geolocation-button ${locationLoading ? 'bg-gray-400' : ''}`}
                                    disabled={loading || locationLoading}
                                >
                                    {locationLoading ? (
                                        <Loader className="animate-spin w-5 h-5 inline mr-2" />
                                    ) : (
                                        <MapPin className="w-5 h-5 inline mr-2" />
                                    )}
                                    Get Location
                                </button>
                            </div>
                        </div>
                        
                        {/* Submit Button */}
                        <div className="pt-4">
                            <button
                                type="submit"
                                className="submit-button"
                                disabled={loading || locationLoading}
                            >
                                {loading ? (
                                    <>
                                        <Loader className="animate-spin w-5 h-5 inline mr-2" />
                                        Generating Features...
                                    </>
                                ) : (
                                    <>
                                        <TrendingUp className="w-5 h-5 inline mr-2" />
                                        Generate Weather Features
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Results Dashboard */}
                {weatherData && (
                    <div className="results-dashboard">
                        <h2 className="text-xl font-semibold text-gray-800 mb-6 border-b pb-2">
                            Feature Summary (1 Year)
                        </h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <RenderSummaryCard 
                                icon={TrendingUp} 
                                title="Cumulative GDD" 
                                value={weatherData.summary.gdd} 
                                unit="°C Days" 
                            />
                            <RenderSummaryCard 
                                icon={Droplet} 
                                title="Avg. Temperature" 
                                value={weatherData.summary.avgTemp} 
                                unit="°C" 
                            />
                            <RenderSummaryCard 
                                icon={Sun} 
                                title="Avg. Solar Radiation" 
                                value={weatherData.summary.avgSolar} 
                                unit="MJ/m²/day" 
                            />
                        </div>

                        <div className="mt-6">
                            <h3 className="text-lg font-medium text-gray-700 mb-3">Raw Data Snippet (First 5 Days)</h3>
                            <div className="overflow-x-auto border rounded-lg">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Day</th>
                                            {weatherData.features.columns.map(col => (
                                                <th key={col} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{col}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {weatherData.features.data.slice(0, 5).map((row, index) => (
                                            <tr key={index}>
                                                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{index + 1}</td>
                                                {row.map((value, i) => (
                                                    <td key={i} className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">
                                                        {value.toFixed(2)}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;
