package cptutil

import (
	"github.com/askasoft/pango/cpt"
	"github.com/askasoft/pangox/xwa/xcpts"
)

var (
	ConfigCryptor   *xcpts.XCryptor
	SettingCryptor  *xcpts.XCryptor
	UserpassCryptor *xcpts.XCryptor
	PwdrstCryptor   cpt.Cryptor
)

func Init(secret string) error {
	configCryptor, err := xcpts.NewCryptor(secret, "config")
	if err != nil {
		return err
	}

	settingCryptor, err := xcpts.NewCryptor(secret, "setting")
	if err != nil {
		return err
	}

	userpassCryptor, err := xcpts.NewCryptor(secret, "userpass")
	if err != nil {
		return err
	}

	pwdrstCryptor, err := cpt.NewAes256GCMCryptor(secret, "pwdrst")
	if err != nil {
		return err
	}

	ConfigCryptor = configCryptor
	SettingCryptor = settingCryptor
	PwdrstCryptor = pwdrstCryptor
	UserpassCryptor = userpassCryptor
	return nil
}
