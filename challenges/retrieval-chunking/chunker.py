def chunk(text, max_words=100, overlap=20):
    """Split text into overlapping chunks for retrieval."""
    size = max_words * 5
    step = size - overlap * 5
    return [text[i:i + size] for i in range(0, len(text), step)]
