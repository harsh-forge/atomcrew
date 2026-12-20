//! Restart policy (SPEC-P1.3): wait 1 s, 2 s, 4 s … up to 30 s between attempts; give up after
//! five consecutive failures so even repeated startup timeouts reach the Retry button.

use std::time::Duration;

const MAX_FAILURES: u32 = 5;
const STABLE_UPTIME: Duration = Duration::from_secs(120);
const FIRST_DELAY: Duration = Duration::from_secs(1);
const MAX_DELAY: Duration = Duration::from_secs(30);

#[derive(Debug, PartialEq, Eq)]
pub enum Decision {
    Retry { attempt: u32, delay: Duration },
    GiveUp,
}

#[derive(Default)]
pub struct Backoff {
    failures: u32,
}

impl Backoff {
    pub fn record_failure(&mut self) -> Decision {
        self.failures += 1;
        if self.failures >= MAX_FAILURES {
            return Decision::GiveUp;
        }
        Decision::Retry {
            attempt: self.failures,
            delay: delay_for(self.failures),
        }
    }

    pub fn record_uptime(&mut self, uptime: Duration) {
        if uptime >= STABLE_UPTIME {
            self.failures = 0;
        }
    }
}

fn delay_for(attempt: u32) -> Duration {
    let factor = 2u32.saturating_pow(attempt.saturating_sub(1));
    FIRST_DELAY.saturating_mul(factor).min(MAX_DELAY)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn delays_double_up_to_the_cap() {
        let delays: Vec<_> = (1..=7).map(delay_for).map(|d| d.as_secs()).collect();
        assert_eq!(delays, [1, 2, 4, 8, 16, 30, 30]);
    }

    #[test]
    fn gives_up_after_five_consecutive_failures() {
        let mut backoff = Backoff::default();
        for attempt in 1..MAX_FAILURES {
            assert_eq!(
                backoff.record_failure(),
                Decision::Retry {
                    attempt,
                    delay: delay_for(attempt)
                }
            );
        }
        assert_eq!(backoff.record_failure(), Decision::GiveUp);
    }

    #[test]
    fn only_a_stable_run_resets_failures() {
        let mut backoff = Backoff::default();
        backoff.record_failure();
        backoff.record_uptime(Duration::from_secs(5));
        assert_eq!(
            backoff.record_failure(),
            Decision::Retry {
                attempt: 2,
                delay: delay_for(2)
            }
        );
        backoff.record_uptime(STABLE_UPTIME);
        assert_eq!(
            backoff.record_failure(),
            Decision::Retry {
                attempt: 1,
                delay: delay_for(1)
            }
        );
    }
}
