| Structure | Readers | Count set by | Cases | Hillis approximation | Exact power of the planned analysis | Simulated power, jackknife | Simulated power, unbiased | Exact false-positive rate | Simulated type I error, jackknife | Simulated type I error, unbiased |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 4 | exact power (the default), target 0.80 | 308 | 0.815 | 0.801 | 0.816 | 0.816 | 0.0539 | 0.0558 | 0.0563 |
| A | 4 | Hillis approximation, target 0.80 | 290 | 0.801 | 0.788 | 0.808 | 0.809 | 0.0537 | 0.0527 | 0.0531 |
| A | 5 | exact power (the default), target 0.80 | 240 | 0.806 | 0.800 | 0.824 | 0.825 | 0.0516 | 0.0477 | 0.0479 |
| A | 5 | Hillis approximation, target 0.80 | 236 | 0.801 | 0.796 | 0.818 | 0.819 | 0.0516 | 0.0461 | 0.0469 |
| A | 6 | exact power (the default), target 0.80 | 214 | 0.804 | 0.801 | 0.820 | 0.821 | 0.0511 | 0.0486 | 0.0490 |
| A | 6 | Hillis approximation, target 0.80 | 212 | 0.801 | 0.798 | 0.816 | 0.817 | 0.0511 | 0.0493 | 0.0500 |
| A | 6 | exact power (the default), target 0.50 | 92 | 0.502 | 0.502 | 0.498 | 0.503 | 0.0524 | 0.0486 | 0.0501 |
| A | 10 | exact power (the default), target 0.80 | 180 | 0.804 | 0.804 | 0.824 | 0.826 | 0.0512 | 0.0466 | 0.0472 |
| A | 10 | Hillis approximation, target 0.80 | 178 | 0.801 | 0.800 | 0.819 | 0.821 | 0.0512 | 0.0517 | 0.0526 |
| B | 4 | exact power (the default), target 0.80 | 600 (cap) | 0.762 | 0.756 | 0.770 | 0.770 | 0.0637 | 0.0651 | 0.0651 |
| B | 5 | exact power (the default), target 0.80 | 230 | 0.810 | 0.801 | 0.817 | 0.817 | 0.0584 | 0.0556 | 0.0558 |
| B | 5 | Hillis approximation, target 0.80 | 218 | 0.801 | 0.792 | 0.802 | 0.802 | 0.0583 | 0.0556 | 0.0557 |
| B | 6 | exact power (the default), target 0.80 | 144 | 0.810 | 0.803 | 0.818 | 0.818 | 0.0553 | 0.0540 | 0.0542 |
| B | 6 | Hillis approximation, target 0.80 | 138 | 0.800 | 0.793 | 0.804 | 0.805 | 0.0553 | 0.0529 | 0.0532 |
| B | 6 | exact power (the default), target 0.50 | 50 | 0.500 | 0.500 | 0.489 | 0.492 | 0.0563 | 0.0519 | 0.0524 |
| B | 10 | exact power (the default), target 0.80 | 76 | 0.811 | 0.808 | 0.815 | 0.816 | 0.0530 | 0.0527 | 0.0537 |
| B | 10 | Hillis approximation, target 0.80 | 74 | 0.803 | 0.800 | 0.804 | 0.806 | 0.0531 | 0.0519 | 0.0530 |

| Structure | Readers | Cases | Predicted power (chi-square test) | Simulated power, jackknife | Simulated power, unbiased | Simulated type I error, jackknife | Simulated type I error, unbiased |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 4 | 150 | 0.802 | 0.824 | 0.829 | 0.0474 | 0.0499 |
| A | 5 | 178 | 0.804 | 0.822 | 0.826 | 0.0498 | 0.0516 |
| A | 6 | 174 | 0.802 | 0.816 | 0.820 | 0.0491 | 0.0503 |
| A | 6 | 86 | 0.506 | 0.507 | 0.518 | 0.0457 | 0.0486 |
| A | 10 | 154 | 0.805 | 0.823 | 0.827 | 0.0482 | 0.0496 |
| B | 4 | 86 | 0.803 | 0.802 | 0.812 | 0.0445 | 0.0476 |
| B | 5 | 74 | 0.810 | 0.809 | 0.819 | 0.0483 | 0.0522 |
| B | 6 | 64 | 0.806 | 0.808 | 0.818 | 0.0478 | 0.0518 |
| B | 6 | 40 | 0.607 | 0.585 | 0.610 | 0.0486 | 0.0568 |
| B | 10 | 64 | 0.803 | 0.795 | 0.805 | 0.0522 | 0.0558 |

| Structure | Readers | Cases, exact plan | Cases, Hillis approximation | At the Hillis-sized count: approximation | exact power | simulated, jackknife | simulated, unbiased | At the exact-plan count: exact power | simulated, jackknife | simulated, unbiased |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 4 | 308 | 290 | 0.801 | 0.788 | 0.808 | 0.809 | 0.801 | 0.816 | 0.816 |
| A | 5 | 240 | 236 | 0.801 | 0.796 | 0.818 | 0.819 | 0.800 | 0.824 | 0.825 |
| A | 6 | 214 | 212 | 0.801 | 0.798 | 0.816 | 0.817 | 0.801 | 0.820 | 0.821 |
| A | 10 | 180 | 178 | 0.801 | 0.800 | 0.819 | 0.821 | 0.804 | 0.824 | 0.826 |
| B | 4 | 600 (cap) | 600 (cap) | 0.762 | 0.756 | 0.770 | 0.770 | 0.756 | 0.770 | 0.770 |
| B | 5 | 230 | 218 | 0.801 | 0.792 | 0.802 | 0.802 | 0.801 | 0.817 | 0.817 |
| B | 6 | 144 | 138 | 0.800 | 0.793 | 0.804 | 0.805 | 0.803 | 0.818 | 0.818 |
| B | 10 | 76 | 74 | 0.803 | 0.800 | 0.804 | 0.806 | 0.808 | 0.815 | 0.816 |
