/* Validation study (k), analysis B: exact beta-binomial test with an estimated intraclass correlation.
   For each of R simulated studies, the lower tail P(E <= e_obs) of the total number of errors E = sum_i X_i, where X_i is beta-binomial
   (m_i units, error probability q = 1 - p0, intraclass correlation rho), by exact convolution truncated at e_obs (the truncated
   convolution is exact for every index <= e_obs). P(E <= e_obs) equals P(S >= s_obs) for the correct calls S = N - E, the one-sided
   P value. m is an R x C integer matrix in column-major order. Compile: R CMD SHLIB bbtail.c */
#include <R.h>
#include <math.h>
#include <stdlib.h>
void bbtail(int *R, int *C, int *m, double *q, double *rho, int *eobs, double *out) {
  int nr = *R, nc = *C, mmax = 0;
  for (long i = 0; i < (long)nr * nc; i++) if (m[i] > mmax) mmax = m[i];
  double *pmf = (double *) malloc((size_t)(mmax + 2) * sizeof(double));
  int emax = 0; for (int r = 0; r < nr; r++) if (eobs[r] > emax) emax = eobs[r];
  double *d = (double *) malloc((size_t)(emax + 2) * sizeof(double));
  for (int r = 0; r < nr; r++) {
    int e = eobs[r]; double rh = rho[r], qq = *q;
    if (e < 0) { out[r] = 0.0; continue; }
    for (int t = 0; t <= e; t++) d[t] = 0.0; d[0] = 1.0;
    int top = 0;                                   /* largest index that can be non-zero so far (capped at e) */
    for (int c = 0; c < nc; c++) {
      int mi = m[r + (long)c * nr]; if (mi <= 0) continue;
      int kmax = (mi < e) ? mi : e;
      if (rh <= 1e-12) {                            /* binomial */
        pmf[0] = pow(1.0 - qq, (double) mi);
        for (int k = 0; k < kmax; k++) pmf[k + 1] = pmf[k] * ((double)(mi - k) / (double)(k + 1)) * (qq / (1.0 - qq));
      } else {
        double s = 1.0 / rh - 1.0, a = qq * s, b = (1.0 - qq) * s, p0 = 1.0;
        for (int j = 0; j < mi; j++) p0 *= (b + j) / (a + b + j);
        pmf[0] = p0;
        for (int k = 0; k < kmax; k++) pmf[k + 1] = pmf[k] * ((double)(mi - k) / (double)(k + 1)) * ((a + k) / (b + mi - k - 1.0));
      }
      int ntop = top + mi; if (ntop > e) ntop = e;
      for (int t = ntop; t >= 0; t--) {
        int kh = (t < kmax) ? t : kmax, kl = (t - top > 0) ? (t - top) : 0; double sum = 0.0;
        for (int k = kl; k <= kh; k++) sum += pmf[k] * d[t - k];
        d[t] = sum;
      }
      top = ntop;
    }
    double tail = 0.0; for (int t = 0; t <= e && t <= top; t++) tail += d[t];
    out[r] = tail;
  }
  free(pmf); free(d);
}
