document.addEventListener('DOMContentLoaded', () => {
    const submitBtn = document.getElementById('submit-btn');
    const inputArea = document.getElementById('graph-input');
    const outputContainer = document.getElementById('output-container');
    const jsonOutput = document.getElementById('json-output');
    const copyBtn = document.getElementById('copy-btn');
    const errorToast = document.getElementById('error-message');

    function showError(message) {
        errorToast.textContent = message;
        errorToast.classList.remove('hidden');
        outputContainer.classList.add('hidden');
    }

    function hideError() {
        errorToast.classList.add('hidden');
    }

    submitBtn.addEventListener('click', async () => {
        hideError();
        
        // Disable button state
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span>Processing...</span>';
        submitBtn.disabled = true;

        try {
            // Validate input JSON
            let requestData;
            try {
                requestData = JSON.parse(inputArea.value);
            } catch (e) {
                throw new Error("Invalid JSON format. Please check your syntax.");
            }

            if (!requestData.data || !Array.isArray(requestData.data)) {
                throw new Error("Payload must contain a 'data' array.");
            }

            // Call API
            const response = await fetch('/bfhl', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || `Server error: ${response.status}`);
            }

            // Display success
            jsonOutput.textContent = JSON.stringify(result, null, 2);
            outputContainer.classList.remove('hidden');

            // Scroll to output
            outputContainer.scrollIntoView({ behavior: 'smooth' });

        } catch (error) {
            showError(error.message);
        } finally {
            // Restore button state
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });

    copyBtn.addEventListener('click', () => {
        const textToCopy = jsonOutput.textContent;
        navigator.clipboard.writeText(textToCopy).then(() => {
            const originalText = copyBtn.textContent;
            copyBtn.textContent = 'Copied!';
            copyBtn.style.color = 'var(--success-color)';
            
            setTimeout(() => {
                copyBtn.textContent = originalText;
                copyBtn.style.color = '';
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    });
});
