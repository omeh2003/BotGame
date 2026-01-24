FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY bot/ ./bot/
COPY campaigns/ ./campaigns/
COPY schemas/ ./schemas/

# Create data directory for SQLite
RUN mkdir -p /app/data

# Default command
CMD ["python", "-m", "bot.main"]
