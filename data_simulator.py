# data_simulator.py
import requests
import random
import time
from datetime import datetime

# STEP 1: Replace this with your OWN Write API Key from ThingSpeak
WRITE_API_KEY = "ONZRZ6M3VGS83GQL"  # Yahan apni API key daalein
URL = f"https://api.thingspeak.com/update?api_key={WRITE_API_KEY}"

def send_sensor_data():
    """Generates and sends random sensor data to ThingSpeak"""
    # Generate realistic fake values
    sensor_data = {
        'field1': round(random.uniform(10, 90), 2),  # Soil Moisture %
        'field2': round(random.uniform(15, 40), 2),  # Temperature °C
        'field3': round(random.uniform(20, 90), 2),  # Humidity %
        'field4': round(random.uniform(0, 1200), 2)  # Light Lux
    }

    try:
        # Send data to ThingSpeak
        response = requests.get(URL, params=sensor_data)
        if response.status_code == 200:
            print(f"{datetime.now().strftime('%H:%M:%S')} Data Sent: {sensor_data}")
        else:
            print("Failed to send data. Check your API key.")
    except Exception as e:
        print(f"An error occurred: {e}")

# Main loop
print("AgriSense Simulator Started...")
while True:
    send_sensor_data()
    time.sleep(20)  # Send data every 20 seconds