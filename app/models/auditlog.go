package models

import (
	"time"

	"github.com/askasoft/pango/sqx"
)

const (
	AL_TENANTS_CREATE         = "tenants.create"
	AL_TENANTS_RENAME         = "tenants.rename"
	AL_TENANTS_DELETE         = "tenants.delete"
	AL_LOGIN_LOGIN            = "login.login"
	AL_LOGIN_PWDRST           = "login.password-reset"
	AL_LOGIN_PWDCHG           = "login.password-change"
	AL_USERS_CREATE           = "users.create"
	AL_USERS_UPDATE           = "users.update"
	AL_USERS_UPDATES          = "users.updates"
	AL_USERS_DELETES          = "users.deletes"
	AL_USERS_IMPORT_START     = "users.import-start"
	AL_USERS_IMPORT_CANCEL    = "users.import-cancel"
	AL_SETTINGS_UPDATE        = "settings.update"
	AL_SETTINGS_IMPORT        = "settings.import"
	AL_FILES_DELETES          = "files.deletes"
	AL_FILES_UPDATES          = "files.updates"
	AL_DEMOS_SENDMAIL_START   = "demos.sendmail-start"
	AL_DEMOS_SENDMAIL_CANCEL  = "demos.sendmail-cancel"
	AL_PETS_CREATE            = "pets.create"
	AL_PETS_UPDATE            = "pets.update"
	AL_PETS_UPDATES           = "pets.updates"
	AL_PETS_DELETES           = "pets.deletes"
	AL_PETS_RESET_START       = "pets.reset-start"
	AL_PETS_RESET_CANCEL      = "pets.reset-cancel"
	AL_PETS_CLEAR_START       = "pets.clear-start"
	AL_PETS_CLEAR_CANCEL      = "pets.clear-cancel"
	AL_PETS_CAT_CREATE_START  = "pets.catgen-start"
	AL_PETS_CAT_CREATE_CANCEL = "pets.catgen-cancel"
	AL_PETS_DOG_CREATE_START  = "pets.doggen-start"
	AL_PETS_DOG_CREATE_CANCEL = "pets.doggen-cancel"
)

var AL_FUNACTS = []string{
	AL_TENANTS_CREATE,
	AL_TENANTS_RENAME,
	AL_TENANTS_DELETE,
	AL_LOGIN_LOGIN,
	AL_LOGIN_PWDRST,
	AL_LOGIN_PWDCHG,
	AL_USERS_CREATE,
	AL_USERS_UPDATE,
	AL_USERS_UPDATES,
	AL_USERS_DELETES,
	AL_USERS_IMPORT_START,
	AL_USERS_IMPORT_CANCEL,
	AL_PETS_DOG_CREATE_START,
	AL_PETS_DOG_CREATE_CANCEL,
	AL_SETTINGS_UPDATE,
	AL_SETTINGS_IMPORT,
	AL_FILES_DELETES,
	AL_FILES_UPDATES,
	AL_DEMOS_SENDMAIL_START,
	AL_DEMOS_SENDMAIL_CANCEL,
	AL_PETS_CREATE,
	AL_PETS_UPDATE,
	AL_PETS_UPDATES,
	AL_PETS_DELETES,
	AL_PETS_RESET_START,
	AL_PETS_RESET_CANCEL,
	AL_PETS_CLEAR_START,
	AL_PETS_CLEAR_CANCEL,
	AL_PETS_CAT_CREATE_START,
	AL_PETS_CAT_CREATE_CANCEL,
	AL_PETS_DOG_CREATE_START,
	AL_PETS_DOG_CREATE_CANCEL,
}

type AuditLogEx struct {
	AuditLog

	User   string
	Detail string
}

type AuditLog struct {
	ID     int64            `gorm:"not null;primaryKey;autoIncrement" json:"id"`
	Date   time.Time        `gorm:"not null;" json:"date"`
	UID    int64            `gorm:"column:uid;not null" json:"uid"`
	CIP    string           `gorm:"column:cip;size:40;not null" json:"cip"`
	Role   string           `gorm:"size:1;not null" json:"role"`
	Func   string           `gorm:"size:32;not null" json:"func"`
	Action string           `gorm:"size:32;not null" json:"action"`
	Params sqx.JSONAnyArray `gorm:"type:jsonb" json:"params,omitempty"`
}

func (al *AuditLog) String() string {
	return toString(al)
}
