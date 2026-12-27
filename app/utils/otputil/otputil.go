package otputil

import (
	"encoding/base32"
	"time"

	"github.com/askasoft/pango/str"
	"github.com/xlzd/gotp"
)

func encodeSecret(s string) string {
	return base32.StdEncoding.EncodeToString(str.UnsafeBytes(s))
}

func NewTOTP(secret string, interval time.Duration) *gotp.TOTP {
	return gotp.NewTOTP(encodeSecret(secret), 6, int(interval.Seconds()), nil)
}

func TOTPVerify(totp *gotp.TOTP, interval time.Duration, passcode string) bool {
	if passcode == "" {
		return false
	}

	tm := time.Now()
	if totp.VerifyTime(passcode, tm) {
		return true
	}

	tm = tm.Add(-interval)
	return totp.VerifyTime(passcode, tm)
}
