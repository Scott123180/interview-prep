def partitionList(head, threshold):
    low = lt = ListNode()
    high = ht = ListNode()
    while head:
        if head.val < threshold:
            lt.next = head
            lt = head
        else:
            ht.next = head
            ht = head
        head = head.next
    ht.next = None
    lt.next = high.next
    return low.next
