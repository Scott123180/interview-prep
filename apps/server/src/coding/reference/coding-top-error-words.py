import heapq
from collections import Counter

def topWords(words, k):
    count = Counter(words)
    return [w for _, w in heapq.nsmallest(k, ((-c, w) for w, c in count.items()))]
