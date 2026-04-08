document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('chat-form');
    const input = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const micButton = document.getElementById('mic-button');
    const messageList = document.getElementById('message-list');
    const emptyState = document.getElementById('empty-state');
    const chatWindow = document.getElementById('chat-window');

    // Speech Recognition Setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    let isRecording = false;

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        
        recognition.onstart = () => {
            isRecording = true;
            micButton.classList.add('recording');
            input.placeholder = "Listening...";
        };
        
        recognition.onresult = (event) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    input.value = event.results[i][0].transcript;
                }
            }
            if (finalTranscript) {
                input.value = finalTranscript;
                sendButton.disabled = false;
            }
        };
        
        recognition.onend = () => {
            isRecording = false;
            micButton.classList.remove('recording');
            input.placeholder = "Type or speak how you're feeling...";
        };

        recognition.onerror = (e) => {
            console.error(e);
            isRecording = false;
            micButton.classList.remove('recording');
            input.placeholder = "Type or speak how you're feeling...";
        };

        micButton.addEventListener('click', () => {
            if (isRecording) {
                recognition.stop();
            } else {
                recognition.start();
            }
        });
    } else {
        if (micButton) micButton.style.display = 'none'; // Hide if not supported
    }

    // Text to Speech Setup
    function speakText(text) {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel(); // Stop any previous
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 0.95; // calming pace
            utterance.pitch = 1.0;
            // Best attempt to pick a reassuring voice
            let voices = window.speechSynthesis.getVoices();
            let preferredVoice = voices.find(v => v.name.includes("Female") || v.name.includes("Google US English"));
            if (preferredVoice) utterance.voice = preferredVoice;
            window.speechSynthesis.speak(utterance);
        }
    }
    
    // Some browsers load voices asynchronously
    if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }

    // Enable/disable send button based on input
    input.addEventListener('input', () => {
        sendButton.disabled = input.value.trim() === '';
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const text = input.value.trim();
        if (!text) return;

        // Hide empty state if visible
        if (emptyState) {
            emptyState.style.display = 'none';
        }

        // Add user message to UI
        addMessage(text, 'user');
        input.value = '';
        sendButton.disabled = true;

        // Show typing indicator
        const typingId = showTypingIndicator();

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });

            const data = await response.json();
            
            // Remove typing indicator
            removeElement(typingId);

            // Update UI based on emotion
            updateThemeForEmotion(data.emotion);

            // Add bot message
            addMessage(data.response, 'bot', data.emotion);
            
            // Speak response
            speakText(data.response);

        } catch (err) {
            console.error('Error sending message:', err);
            removeElement(typingId);
            addMessage("I'm having a little trouble connecting right now. Please try again soon.", 'bot');
        }
    });

    function addMessage(text, sender, emotion = null) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}`;
        
        let html = '';
        if (sender === 'bot' && emotion) {
            html += `<span class="emotion-tag">${emotion}</span><br>`;
        }
        html += text;
        
        msgDiv.innerHTML = html;
        messageList.appendChild(msgDiv);
        scrollToBottom();
    }

    function showTypingIndicator() {
        const typingDiv = document.createElement('div');
        const id = 'typing-' + Date.now();
        typingDiv.id = id;
        typingDiv.className = 'message bot typing';
        typingDiv.innerHTML = `
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        `;
        messageList.appendChild(typingDiv);
        scrollToBottom();
        return id;
    }

    function removeElement(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function scrollToBottom() {
        chatWindow.scrollTo({
            top: chatWindow.scrollHeight,
            behavior: 'smooth'
        });
    }

    function updateThemeForEmotion(emotion) {
        // Reset old classes
        document.body.classList.remove('emotion-sad', 'emotion-angry', 'emotion-anxious', 'emotion-happy');
        
        if (emotion === 'Sad') document.body.classList.add('emotion-sad');
        if (emotion === 'Angry') document.body.classList.add('emotion-angry');
        if (emotion === 'Anxious') document.body.classList.add('emotion-anxious');
        if (emotion === 'Happy') document.body.classList.add('emotion-happy');
    }
});
