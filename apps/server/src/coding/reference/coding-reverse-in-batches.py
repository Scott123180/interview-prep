def reverseBatches(head, k):
    dummy = ListNode(0, head)
    before = dummy
    while True:
        probe = before
        for _ in range(k):
            probe = probe.next
            if probe is None:
                return dummy.next
        prev, cur = None, before.next
        for _ in range(k):
            cur.next, prev, cur = prev, cur, cur.next
        first = before.next
        before.next = prev
        first.next = cur
        before = first
