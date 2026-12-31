def dropFromEnd(head, k):
    dummy = ListNode(0, head)
    lead = slow = dummy
    for _ in range(k + 1):
        lead = lead.next
    while lead:
        lead = lead.next
        slow = slow.next
    slow.next = slow.next.next
    return dummy.next
