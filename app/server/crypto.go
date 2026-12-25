package server

import (
	"context"
	"fmt"
	"time"

	"github.com/askasoft/pango/ini"
	"github.com/askasoft/pango/log"
	"github.com/askasoft/pango/str"
	"github.com/askasoft/pangox-xdemo/app"
	"github.com/askasoft/pangox-xdemo/app/utils/cptutil"
	"github.com/askasoft/pangox-xdemo/app/utils/kmsutil"
	"github.com/askasoft/pangox/xwa"
)

const kmsDecryptTimeout = 30 * time.Second

// setupCrypto
//  1. decrypt "[app] secret" if the value is started with "kms:"
//  2. decrypt ini values if it's value is started with "enc:"
func setupCrypto() error {
	if err := resolveSecret(); err != nil {
		return err
	}

	if err := cptutil.Init(app.Secret()); err != nil {
		return err
	}

	return decryptIniValues()
}

// resolveSecret decrypt [app] secret
func resolveSecret() error {
	xwa.Secret = ini.GetString("app", "secret", "~ pangox-xdemo ~")

	if !kmsutil.IsEncrypted(xwa.Secret) {
		// log.Warn("[app] secret is not protected by KMS (development mode)")
		return nil
	}

	ctx, cancel := context.WithTimeout(context.Background(), kmsDecryptTimeout)
	defer cancel()

	plain, err := kmsutil.Decrypt(ctx, xwa.Secret)
	if err != nil {
		return fmt.Errorf("failed to decrypt [app] secret: %w", err)
	}

	log.Info("[app] secret decrypted by KMS")

	xwa.Secret = plain

	return nil
}

func decryptIniValues() error {
	cfg := ini.Default()
	if cfg == nil {
		return nil
	}

	items := []string{}
	for _, sec := range cfg.Sections() {
		for _, key := range sec.Keys() {
			val := sec.GetString(key)
			if !cptutil.ConfigCryptor.IsEncryptedString(val) {
				continue
			}

			plain, err := cptutil.ConfigCryptor.DecryptString(val)
			if err != nil {
				return fmt.Errorf("failed to decrypt [%s] %s: %w", sec.Name(), key, err)
			}

			sec.Set(key, plain)
			items = append(items, "["+sec.Name()+"] "+key)
		}
	}

	if len(items) > 0 {
		log.Infof("Decrypted %d encrypted config value(s): %s", len(items), str.Join(items, ", "))
	}

	return nil
}
