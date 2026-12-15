FROM pytorch/pytorch:2.5.1-cuda12.4-cudnn9-runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOST=0.0.0.0 \
    PORT=7860 \
    DEVICE=cuda \
    TORCH_DTYPE=float16 \
    CONMED_REQUIRE_API_KEY=true

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

COPY APIs ./APIs
COPY Python ./Python
COPY main.py ./main.py

EXPOSE 7860
CMD ["python", "main.py"]
