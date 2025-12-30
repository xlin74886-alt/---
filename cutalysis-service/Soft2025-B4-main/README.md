# Video Processing System

A comprehensive video processing system that provides automatic subtitle generation, content summarization, translation, and PPT creation from video files.

## Features

- **Video Upload & Processing**: Upload video files and process them automatically
- **Subtitle Generation**: Extract audio and generate subtitles using Whisper AI
- **Content Analysis**:
  - Summary generation from video content
  - Key point extraction
  - Syllabus creation for educational content
- **Translation**: Multi-language translation support (English, Japanese)
- **PPT Generation**: Automatic PowerPoint presentation creation
- **Task Management**: Asynchronous task processing with Redis
- **RESTful API**: Complete API for all functionalities

## Technology Stack

- **Backend**: Flask (Python)
- **AI/ML**: OpenAI Whisper,  Qwen3:14B
- **Database**: Redis for task management
- **Browser Automation**: Selenium WebDriver
- **File Processing**: FFmpeg, python-pptx, aspose-slides
- **Frontend Integration**: CORS enabled for web applications

## Installation

### Prerequisites

- Python 3.10
- Redis server
- FFmpeg
- Microsoft Edge browser (for PPT generation)
- Ollama

### Setup

1. **Clone the repository**

```bash
git clone https://github.com/Aibiles/Soft2025-B4.git
cd Soft2025-B4
```

2. **Install dependencies**

```bash
conda env create -f environment.yml
```

3. **Start Redis server**

```bash
redis-server
```

4. **Start qwen3:14B ollama**
```bash
ollama run qwen3:14B
```

5. **Run the application**

```bash
python app.py
```

The application will be available at `http://localhost:5000`

## Project Structure

```
├── app.py                 # Main Flask application
├── processor/
│   ├── task.py           # Task management system
│   ├── audio_processor.py # Audio processing with Whisper
│   └── ppt_processor.py  # PPT generation logic
├── helpers/
│   ├── df_helpers.py     # Data processing utilities
│   └── prompts.py        # AI prompt templates
├── user_data/
│   ├── uploads/          # Uploaded video files
│   ├── outputs/          # Generated subtitle files
│   ├── PPT/             # Generated presentations
│   └── cache/           # Temporary files
│── openapi.json	# Api documents(ApiFox)
└── environment.yaml      # Python environment
```

### File Paths

- Upload directory: `user_data/uploads/`
- Output directory: `user_data/outputs/`
- PPT directory: `user_data/PPT/`
- Cache directory: `user_data/cache/`

## Task Processing Flow

1. **Video Upload**: File uploaded to uploads directory
2. **Task Creation**: Automatic task creation with multiple subtasks
3. **Audio Extraction**: Extract audio from video using FFmpeg
4. **Subtitle Generation**: Generate subtitles using Whisper AI
5. **Content Analysis**: Generate summary, extract key points, create syllabus
6. **Translation**: Translate content to target languages
7. **PPT Generation**: Create PowerPoint presentations
8. **Result Delivery**: Provide download links and API access
