# Renders the README overview diagram (overview.py) without installing anything on the host:
#   docker build -t mm-events-diagrams deploy/diagrams
#   docker run --rm -v "$PWD/deploy/diagrams:/work" mm-events-diagrams
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends graphviz fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir diagrams==0.25.1

WORKDIR /work
CMD ["python", "overview.py"]
