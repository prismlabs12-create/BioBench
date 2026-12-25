"""Core DNA sequence analysis functions."""

COMPLEMENT = str.maketrans("ATGC", "TACG")


def validate_sequence(sequence):
    sequence = "".join(sequence.split()).upper()

    if not sequence:
        raise ValueError("DNA sequence cannot be empty.")

    invalid = set(sequence) - set("ATGC")

    if invalid:
        raise ValueError(
            f"Invalid DNA characters: {', '.join(sorted(invalid))}"
        )

    return sequence


def analyze_sequence(sequence):
    sequence = validate_sequence(sequence)
    length = len(sequence)

    counts = {
        base: sequence.count(base)
        for base in "ATGC"
    }

    gc_content = (
        (counts["G"] + counts["C"]) / length
    ) * 100

    distribution = {
        base: (count / length) * 100
        for base, count in counts.items()
    }

    return {
        "length": length,
        "counts": counts,
        "distribution": distribution,
        "gc_content": gc_content,
    }


def reverse_complement(sequence):
    sequence = validate_sequence(sequence)
    return sequence.translate(COMPLEMENT)[::-1]


def transcribe_to_rna(sequence):
    sequence = validate_sequence(sequence)
    return sequence.replace("T", "U")
