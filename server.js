const express = require('express');
const cors = require('cors');
const path = require('path');
const { processGraphData } = require('./services/graphService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Root route to serve the frontend (though express.static handles index.html)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Main API Endpoint
app.post('/bfhl', (req, res) => {
    try {
        const { data } = req.body;

        // Basic validation for request body structure
        if (!data || !Array.isArray(data)) {
            return res.status(400).json({
                is_success: false,
                message: "Invalid request payload. Expected { 'data': [...] }"
            });
        }

        // Process data
        const result = processGraphData(data);

        // Final structured response
        const finalResponse = {
            is_success: true,
            user_id: "john_doe_01012000",
            email_id: "john@example.com",
            college_roll_number: "12345678",
            ...result
        };

        return res.json(finalResponse);
    } catch (error) {
        console.error('Server error processing request:', error);
        return res.status(500).json({
            is_success: false,
            message: "Internal server error"
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is up and running on port ${PORT}`);
});
