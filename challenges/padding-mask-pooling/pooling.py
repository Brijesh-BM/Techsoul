def collate(sequences, pad_id=0, max_len=8):
    """Turn token id lists into (ids, mask) of equal length."""
    ids, mask = [], []
    for seq in sequences:
        padded = seq[:max_len] + [pad_id] * (max_len - len(seq))
        ids.append(padded)
        mask.append([0 if token == pad_id else 1 for token in padded])
    return ids, mask


def mean_pool(vectors, mask):
    """vectors[batch][token][dim] -> one averaged vector per sequence."""
    return [[sum(column) / len(column) for column in zip(*sequence)] for sequence in vectors]
