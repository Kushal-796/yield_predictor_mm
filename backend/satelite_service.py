import rasterio
from rasterio.mask import mask
from shapely.geometry import Polygon
import fiona
import numpy as np
import os
from datetime import datetime

# Path to the GeoJSON file (relative to backend/)
FIELD_BOUNDARY_PATH = 'field_boundary.geojson'

def calculate_ndvi(band_nir, band_red):
    """Calculates the Normalized Difference Vegetation Index (NDVI)."""
    # Formula: (NIR - Red) / (NIR + Red)
    # Avoid division by zero by using a small epsilon
    ndvi = (band_nir.astype(float) - band_red.astype(float)) / \
           (band_nir + band_red + 1e-6)
    return ndvi

def fetch_and_process_satellite_features(target_date_str):
    """
    Simulates fetching a satellite image for a given date and extracts NDVI.
    
    NOTE: In a real application, this function would use a library (like sentinelhub 
    or GEE Python API) to download a GeoTIFF URL based on the target_date_str.
    For demonstration, we use a single mock file and date.
    """
    
    # --- SIMULATION SECTION ---
    # Replace this with your actual image download/API call logic later.
    # IMPORTANT: You must acquire a GeoTIFF image file (e.g., from Sentinel-2 or MODIS)
    # containing the Red (Band 4) and Near-Infrared (Band 8) channels for a relevant date.
    
    # MOCK FILE NAME: Assume this file exists in your backend directory for testing
    MOCK_TIF_PATH = 'mock_satellite_image.tif'
    
    if not os.path.exists(MOCK_TIF_PATH):
        # If the mock file doesn't exist, we skip the processing and return None.
        print(f"🟡 WARNING: Mock satellite image '{MOCK_TIF_PATH}' not found. Skipping satellite features.")
        return None
    # --- END SIMULATION SECTION ---
    
    # 1. Load the field boundary GeoJSON
    with fiona.open(FIELD_BOUNDARY_PATH, "r") as shapefile:
        geometries = [feature["geometry"] for feature in shapefile]
        
    if not geometries:
        raise Exception("GeoJSON file is empty or invalid.")

    # 2. Open the image and extract the necessary bands
    try:
        with rasterio.open(MOCK_TIF_PATH) as src:
            # Assuming Band 4 (Red) is the first band and Band 8 (NIR) is the second 
            # (This order depends on the source TIF you download)
            band_red = src.read(1) # Read Band 1 (often Red)
            band_nir = src.read(2) # Read Band 2 (often NIR)

            # 3. Calculate the full NDVI raster
            ndvi_raster = calculate_ndvi(band_nir, band_red)

            # Create a memory file to mask the calculated NDVI
            with rasterio.io.MemoryFile() as memfile:
                with memfile.open(
                    driver='GTiff',
                    height=src.height,
                    width=src.width,
                    count=1,
                    dtype=ndvi_raster.dtype,
                    crs=src.crs,
                    transform=src.transform,
                    nodata=-9999
                ) as dst:
                    dst.write(ndvi_raster, 1)
                    
                    # 4. Mask the NDVI raster using the field geometry
                    masked_ndvi, out_transform = mask(dst, geometries, crop=True, filled=True)
                    
                    # 5. Calculate Zonal Statistics (Mean NDVI)
                    # Filter out nodata values (which are typically the fill value)
                    valid_pixels = masked_ndvi[masked_ndvi != dst.nodata]
                    
                    if valid_pixels.size > 0:
                        mean_ndvi = np.nanmean(valid_pixels)
                        # Return the feature set as a dictionary
                        return {
                            'date': target_date_str,
                            'mean_ndvi': mean_ndvi.item(), # .item() converts numpy float to Python float
                            'ndvi_count': valid_pixels.size
                        }
                    else:
                        print("🟡 Zonal Statistics Warning: No valid pixels found within boundary.")
                        return None
    
    except rasterio.RasterioIOError as e:
        print(f"❌ Rasterio Error: Could not read satellite file. {e}")
        return None
    except Exception as e:
        print(f"❌ Satellite Processing General Error: {e}")
        return None
