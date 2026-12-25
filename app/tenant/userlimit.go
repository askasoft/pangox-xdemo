package tenant

import (
	"fmt"

	"github.com/askasoft/pango/sqx/sqlx"
)

type UserLimitError struct {
	Limit int // 上限
	Count int // 操作した後に数えたユーザーの数
}

func (ule *UserLimitError) Error() string {
	return fmt.Sprintf("user limit exceeded (%d > %d)", ule.Count, ule.Limit)
}

func (tt *Tenant) UserLimit() int {
	return tt.SI("tenant_user_limit")
}

func (tt *Tenant) CheckUserLimit(tx sqlx.Sqlx, fn func() error) error {
	limit := tt.UserLimit()
	if limit <= 0 {
		return fn()
	}

	before, err := tt.CountLimitedUsers(tx)
	if err != nil {
		return err
	}

	if err := fn(); err != nil {
		return err
	}

	after, err := tt.CountLimitedUsers(tx)
	if err != nil {
		return err
	}

	if after > before && after > limit {
		return &UserLimitError{Limit: limit, Count: after}
	}
	return nil
}
