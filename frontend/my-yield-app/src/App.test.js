import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, MapPin, Loader, TrendingUp, Sun, Droplet } from 'lucide-react';

// --- Utility Functions ---

// Get today's date in YYYY-MM-DD format for the input field
const getTodayDateInput = () => new Date().toISOString().split('T')[0];

// Get date one year ago in YYYY-MM-DD format for the input field
const getOneYearAgoInput = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().split('T')[0];
};

// Convert YYYY-MM-DD to YYYYMMDD for the Python API
const formatToAPI = (dateStr) => dateStr.replace(/-/g, '');

// --- Main Application Component ---
const App = () => {
    // Initial dates default to 1 year ago to today
    const initialStartDate = getOneYearAgoInput();
    const initialEndDate = getTodayDateInput();

    // State for Location Input
    const [latitude, setLatitude] = useState('17.54');
    const [longitude, setLongitude] = useState('78.39');
    
    // State for Date Range (Hidden from user, derived dynamically)
    const [startDate] = useState(initialStartDate);
    const [endDate] = useState(initialEndDate);

    // State for Fetching Status and Data
    const [loading, setLoading] = useState(false);
    const [locationLoading, setLocationLoading] = useState(false);
    const [error, setError] = useState('');
    const [weatherData, setWeatherData] = useState(null);

    // Placeholder for the ACTUAL backend endpoint
    // NOTE: In a real app, this would be a POST endpoint hitting your Django/Flask server
    const BACKEND_ENDPOINT = '/api/weather-features'; 
    
    // --- Geolocation Handler ---
    const getCurrentLocation = useCallback(() => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser.');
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

        // Simple validation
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
            // --- Simulated Fetch to Hypothetical Backend ---
            console.log("Simulating API call to backend with payload:", payload);
            
            // In the live environment, you would use fetch:
            /*
            const response = await fetch(BACKEND_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (!response.ok) { throw new Error(`HTTP error! status: ${response.status}`); }
            const data = await response.json();
            */

            // --- SIMULATION (REPLACE WITH REAL FETCH LATER) ---
            await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate loading time
            const mockData = {
                columns: ['Temp_Min_C', 'Temp_Max_C', 'GDD_Cumulative', 'Solar_Radiation_MJm2day'],
                index: ['2024-10-17T00:00:00.000Z', '2024-10-18T00:00:00.000Z', '2024-10-19T00:00:00.000Z', '2024-10-20T00:00:00.000Z'],
                data: [
                    [18.5, 29.3, 19.4, 15.1],
                    [19.1, 30.5, 39.8, 16.5],
                    [19.5, 31.0, 60.3, 17.2],
                    [19.8, 30.9, 81.0, 16.9],
                    [20.1, 31.2, 102.3, 17.0],
                ]
            };
            const data = mockData;
            // --- END SIMULATION ---

            const summary = {
                gdd: data.data[data.data.length - 1][2].toFixed(2),
                avgTemp: (data.data.reduce((sum, row) => sum + (row[0] + row[1]) / 2, 0) / data.data.length).toFixed(1),
                avgSolar: (data.data.reduce((sum, row) => sum + row[3], 0) / data.data.length).toFixed(1),
            };
            
            setWeatherData({ features: data, summary });

        } catch (e) {
            setError(`Data processing failed: ${e.message}`);
        } finally {
            setLoading(false);
        }
    };
    
    // Auto-fetch data when component mounts (using default coordinates)
    useEffect(() => {
        // We defer the initial fetch slightly to allow the user to use the GeoLocation button first
        const timer = setTimeout(() => {
            if (!weatherData) handleSubmit();
        }, 500);
        return () => clearTimeout(timer);
    }, []); 

    // --- Render Functions ---

    const RenderSummaryCard = ({ icon: Icon, title, value, unit }) => (
        <div className="bg-white p-4 rounded-xl shadow-lg flex items-center justify-between transition duration-300 hover:shadow-xl">
            <div className="flex items-center space-x-3">
                <Icon className="w-6 h-6 text-indigo-500" />
                <p className="text-sm font-medium text-gray-500">{title}</p>
            </div>
            <div className="text-right">
                <p className="text-2xl font-bold text-gray-800">{value}</p>
                <p className="text-xs text-gray-400">{unit}</p>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-8 font-inter">
            <script src="https://cdn.tailwindcss.com"></script>
            <h1 className="text-4xl font-extrabold text-gray-900 mb-8 text-center">Crop Yield Feature Generator</h1>
            <div className="max-w-4xl mx-auto">
                
                {/* Status and Error Box */}
                {error && (
                    <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded-md" role="alert">
                        <p className="font-bold">Error</p>
                        <p>{error}</p>
                    </div>
                )}
                
                {/* Input and Control Panel */}
                <div className="bg-white p-6 rounded-2xl shadow-2xl mb-8">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center space-x-2">
                        <MapPin className="w-5 h-5"/>
                        <span>Location & Date Range (1 Year Data)</span>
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
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border"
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
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border"
                                    disabled={loading}
                                />
                            </div>

                            {/* Location Button */}
                            <div className="col-span-1 flex items-end">
                                <button
                                    type="button"
                                    onClick={getCurrentLocation}
                                    className={`w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-white font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 ${locationLoading ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700 focus:ring-green-500'}`}
                                    disabled={loading || locationLoading}
                                >
                                    {locationLoading ? (
                                        <Loader className="animate-spin w-5 h-5 inline mr-2" />
                                    ) : (
                                        <MapPin className="w-5 h-5 inline mr-2" />
                                    )}
                                    Use Current Location
                                </button>
                            </div>
                        </div>

                        {/* Date Range (Displayed for reference, but not editable) */}
                        <div className="mt-4 text-sm text-gray-500 p-3 bg-gray-50 rounded-lg">
                            <p>Data Range: Automatically set to 1 year of historical data for feature extraction.</p>
                            <p className="mt-1">
                                **From: {startDate} (YYYYMMDD) **To: {endDate} (Today)**
                            </p>
                        </div>
                        
                        {/* Submit Button */}
                        <div className="pt-4">
                            <button
                                type="submit"
                                className="w-full py-3 px-4 border border-transparent rounded-md shadow-lg text-lg font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500 focus:ring-offset-2 transition duration-150"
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
                    <div className="bg-white p-6 rounded-2xl shadow-2xl">
                        <h2 className="text-xl font-semibold text-gray-800 mb-6 border-b pb-2">
                            Feature Generation Complete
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
                        <p className="mt-4 text-sm text-gray-500">
                            **Note:** In Phase 2, this section will contain a live chart visualization (e.g., Recharts) of the GDD trend.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default App;
