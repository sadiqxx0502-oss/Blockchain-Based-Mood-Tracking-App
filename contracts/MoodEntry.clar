;; MoodEntry.clar
(define-constant CONTRACT_OWNER tx-sender)
(define-constant ERR_NOT_AUTHORIZED (err u100))
(define-constant ERR_ALREADY_LOGGED_TODAY (err u101))
(define-constant ERR_INVALID_MOOD (err u102))
(define-constant ERR_STREAK_UPDATE_FAILED (err u103))
(define-constant ERR_REWARD_MINT_FAILED (err u104))

(define-constant MOOD_HAPPY u1)
(define-constant MOOD_NEUTRAL u2)
(define-constant MOOD_SAD u3)
(define-constant MOOD_ANXIOUS u4)
(define-constant MOOD_EXCITED u5)
(define-constant MOOD_CALM u6)
(define-constant MOOD_ENERGETIC u7)
(define-constant MOOD_DEPRESSED u8)

(define-constant BLOCKS_PER_DAY u144)
(define-constant BASE_REWARD u10)
(define-constant DAILY_BONUS_THRESHOLD u3)
(define-constant DAILY_BONUS_MULTIPLIER u2)

(define-map mood-entries
  { user: principal, day: uint }
  { mood: uint, timestamp: uint, streak-day: uint }
)

(define-map last-log-day principal uint)
(define-map user-daily-bonus principal bool)

(define-read-only (get-current-day)
  (/ block-height BLOCKS_PER_DAY)
)

(define-read-only (get-mood-on-day (user principal) (day uint))
  (map-get? mood-entries { user: user, day: day })
)

(define-read-only (get-user-history (user principal) (limit uint))
  (let ((current-day (get-current-day)))
    (fold get-historical-mood
      (map uintCV (range limit))
      { user: user, start-day: current-day, results: (list) }
    )
  )
)

(define-private (get-historical-mood (offset uint) (acc { user: principal, start-day: uint, results: (list 20 { mood: uint, timestamp: uint, streak-day: uint }) }))
  (let ((day (- (get start-day acc) offset)))
    (match (map-get? mood-entries { user: (get user acc), day: day })
      entry
        (let ((new-list (unwrap-panic (as-max-len? (append (get results acc) entry) u20))))
          { user: (get user acc), start-day: (get start-day acc), results: new-list }
        )
      acc
    )
  )
)

(define-private (is-valid-mood (mood uint))
  (or
    (is-eq mood MOOD_HAPPY)
    (is-eq mood MOOD_NEUTRAL)
    (is-eq mood MOOD_SAD)
    (is-eq mood MOOD_ANXIOUS)
    (is-eq mood MOOD_EXCITED)
    (is-eq mood MOOD_CALM)
    (is-eq mood MOOD_ENERGETIC)
    (is-eq mood MOOD_DEPRESSED)
  )
)

(define-private (calculate-reward (streak-length uint))
  (if (>= streak-length DAILY_BONUS_THRESHOLD)
    (* BASE_REWARD DAILY_BONUS_MULTIPLIER)
    BASE_REWARD
  )
)

(define-public (log-mood (mood uint))
  (let (
    (user tx-sender)
    (current-day (get-current-day))
    (last-day (default-to u0 (map-get? last-log-day user)))
    (is-new-day (not (is-eq last-day current-day)))
    (streak-length (if is-new-day u1 (+ (- current-day last-day) u1)))
    (reward-amount (calculate-reward streak-length))
  )
    (asserts! (is-valid-mood mood) ERR_INVALID_MOOD)
    (asserts! is-new-day ERR_ALREADY_LOGGED_TODAY)

    (map-set mood-entries
      { user: user, day: current-day }
      { mood: mood, timestamp: block-height, streak-day: streak-length }
    )

    (map-set last-log-day user current-day)
    (map-set user-daily-bonus user (>= streak-length DAILY_BONUS_THRESHOLD))

    (match (contract-call? .StreakTracker update-streak user last-day current-day)
      success
        (match (contract-call? .RewardToken mint-for-entry user reward-amount)
          mint-ok (ok { mood: mood, day: current-day, reward: reward-amount })
          mint-err ERR_REWARD_MINT_FAILED
        )
      error ERR_STREAK_UPDATE_FAILED
    )
  )
)

(define-public (force-log-mood-admin (user principal) (mood uint) (day uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (asserts! (is-valid-mood mood) ERR_INVALID_MOOD)
    (asserts! (<= day (get-current-day)) ERR_INVALID_MOOD)

    (map-set mood-entries
      { user: user, day: day }
      { mood: mood, timestamp: (* day BLOCKS_PER_DAY), streak-day: u1 }
    )

    (map-set last-log-day user day)
    (ok true)
  )
)

(define-read-only (get-last-log-day (user principal))
  (map-get? last-log-day user)
)

(define-read-only (has-daily-bonus (user principal))
  (default-to false (map-get? user-daily-bonus user))
)