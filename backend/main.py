from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import os

app = FastAPI()

class ChatRequest(BaseModel):
    text: str

class ChatResponse(BaseModel):
    response: str
    emotion: str
    sentiment: float

@app.get("/health")
async def health_check():
    return {"status": "alive"}

@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    text = req.text.lower()
    
    # Simple mock logic for sentiment & emotion
    emotion = "Neutral"
    sentiment = 0.0
    
    if any(word in text for word in ["sad", "lonely", "depressed", "cry", "awful", "terrible", "bad"]):
        emotion = "Sad"
        sentiment = -0.8
    elif any(word in text for word in ["angry", "frustrated", "mad", "hate", "annoyed"]):
        emotion = "Angry"
        sentiment = -0.7
    elif any(word in text for word in ["anxious", "stressed", "worried", "nervous", "scared", "fear"]):
        emotion = "Anxious"
        sentiment = -0.6
    elif any(word in text for word in ["happy", "good", "great", "awesome", "perfect", "joy", "glad"]):
        emotion = "Happy"
        sentiment = 0.8

    # Generate response based on logic previously defined
    response = ""
    if emotion == "Sad":
        response = "I am so sorry you are feeling this way. You are not alone, and I am here to listen. Try to gently reflect on a small thing that brings you comfort, and let yourself lean into that."
    elif emotion == "Angry":
        response = "It sounds like things are really overwhelming right now, and it is completely valid to feel frustrated. When everything feels like too much, stepping back and doing some slow, deep breathing can help release that tension."
    elif emotion == "Anxious":
        response = "I hear how overwhelmed you are, and it is completely natural to feel stressed. Let's pause and try a quick grounding exercise: take a deep breath in for four seconds, hold it, and slowly exhale."
    elif emotion == "Happy":
        response = "That is so wonderful to hear! It is important to celebrate these bright moments. Take a second to soak in this positive energy and hold onto it throughout your day!"
    else:
        response = "Sometimes a quiet day or just an ordinary moment is exactly what we need. How are you feeling about things today? I'm always here to talk."
        
    return ChatResponse(response=response, emotion=emotion, sentiment=sentiment)

static_dir = os.path.join(os.path.dirname(__file__), "static")
app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
