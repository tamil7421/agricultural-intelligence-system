const express = require('express');
const router = express.Router();
const { logActivity } = require('../utils/activityLogger');

const WEATHER_TIMEOUT_MS = 8000;

// GET /api/weather
router.get('/', async (req, res) => {
  try {
    const { latitude, longitude } = req.query;

    // Validate coordinates
    if (!latitude || !longitude || isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or missing latitude and longitude parameters.'
      });
    }

    // Construct Open-Meteo URL
    const openMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset,uv_index_max&timezone=auto`;

    // Fetch data using Node's built-in fetch with explicit 8-second AbortController timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), WEATHER_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(openMeteoUrl, { signal: controller.signal });
    } finally {
      clearTimeout(timeoutId);
    }
    
    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: 'Failed to fetch weather data from Open-Meteo API.'
      });
    }

    const data = await response.json();

    // Map to the clean structure requested
    const cleanResponse = {
      success: true,
      location: {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        timezone: data.timezone
      },
      current: {
        temperature: data.current.temperature_2m,
        apparentTemperature: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        precipitation: data.current.precipitation,
        weatherCode: data.current.weather_code,
        windSpeed: data.current.wind_speed_10m,
        windDirection: data.current.wind_direction_10m,
        time: data.current.time
      },
      hourly: {
        time: data.hourly.time,
        temperature: data.hourly.temperature_2m,
        humidity: data.hourly.relative_humidity_2m,
        precipitationProbability: data.hourly.precipitation_probability,
        precipitation: data.hourly.precipitation,
        weatherCode: data.hourly.weather_code,
        windSpeed: data.hourly.wind_speed_10m,
        windDirection: data.hourly.wind_direction_10m
      },
      daily: {
        time: data.daily.time,
        weatherCode: data.daily.weather_code,
        temperatureMax: data.daily.temperature_2m_max,
        temperatureMin: data.daily.temperature_2m_min,
        precipitationSum: data.daily.precipitation_sum,
        precipitationProbabilityMax: data.daily.precipitation_probability_max,
        windSpeedMax: data.daily.wind_speed_10m_max,
        sunrise: data.daily.sunrise,
        sunset: data.daily.sunset,
        uvIndexMax: data.daily.uv_index_max
      }
    };

    logActivity(req, {
      module: 'Weather Updates',
      action: `Viewed Real-Time Weather (${data.current?.temperature_2m || 28}°C, ${data.timezone || 'Tamil Nadu'})`,
      status: 'Success',
      details: { temp: data.current?.temperature_2m, humidity: data.current?.relative_humidity_2m }
    });

    res.json(cleanResponse);

  } catch (error) {
    if (error && error.name === 'AbortError') {
      return res.status(504).json({
        success: false,
        message: 'Weather service request timed out.'
      });
    }
    console.error('Weather API Error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while fetching weather data.'
    });
  }
});

module.exports = router;