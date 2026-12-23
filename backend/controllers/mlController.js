const ML_API_URL = 'http://127.0.0.1:5001';

const predictAttack = async (req, res) => {
  try {
    const response = await fetch(`${ML_API_URL}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    res.json({
      success: true,
      ...data
    });

  } catch (error) {
    console.error('[ML SERVICE ERROR]', error.message);

    res.status(503).json({
      success: false,
      error: 'ML prediction service is unavailable',
      details: error.message
    });
  }
};

const mlHealth = async (req, res) => {
  try {
    const response = await fetch(`${ML_API_URL}/health`);
    const data = await response.json();

    res.json({
      success: true,
      mlService: data
    });

  } catch (error) {
    res.status(503).json({
      success: false,
      error: 'ML service is unavailable',
      details: error.message
    });
  }
};

module.exports = {
  predictAttack,
  mlHealth
};