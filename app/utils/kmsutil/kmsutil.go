// Package kmsutil は AWS KMS を用いた値の暗号化・復号を提供する。
//
// 本番・検証環境では、[app] secret を "kms:<base64url>" 形式で設定ファイルに
// 記載する。暗号文は AWS の認証情報と kms:Decrypt 権限が無ければ復号できないため、
// 設定ファイルを Git に置いたままにできる。
//
// 開発環境・ローカルでは [app] secret を平文のまま記載する。
package kmsutil

import (
	"context"
	"errors"

	"github.com/askasoft/pango/str"
	// "github.com/aws/aws-sdk-go-v2/config"
	// "github.com/aws/aws-sdk-go-v2/service/kms"
)

// prefix KMS encrypted value prefix
const prefix = "kms:"

// IsEncrypted return true if s is started with prefix "kms:"
func IsEncrypted(s string) bool {
	return str.StartsWith(s, prefix)
}

// Decrypt decrypt "kms:<base64url>"
func Decrypt(ctx context.Context, s string) (string, error) {
	return s, errors.New("kmsutil: unsupport")
	// if !IsEncrypted(s) {
	// 	return s, nil
	// }

	// blob, err := base64.RawURLEncoding.DecodeString(s[len(prefix):])
	// if err != nil {
	// 	return "", fmt.Errorf("kmsutil: invalid base64url: %w", err)
	// }

	// cli, err := client(ctx)
	// if err != nil {
	// 	return "", err
	// }

	// out, err := cli.Decrypt(ctx, &kms.DecryptInput{CiphertextBlob: blob})
	// if err != nil {
	// 	return "", fmt.Errorf("kmsutil: failed to decrypt: %w", err)
	// }

	// return string(out.Plaintext), nil
}

// Encrypt use aws kms to encrypt plain with keyID. return "kms:<base64url>".
func Encrypt(ctx context.Context, keyID, plain string) (string, error) {
	return plain, errors.New("kmsutil: unsupport")
	// if keyID == "" {
	// 	return "", errors.New("kmsutil: missing key id")
	// }

	// cli, err := client(ctx)
	// if err != nil {
	// 	return "", err
	// }

	// out, err := cli.Encrypt(ctx, &kms.EncryptInput{
	// 	KeyId:     &keyID,
	// 	Plaintext: str.UnsafeBytes(plain),
	// })
	// if err != nil {
	// 	return "", fmt.Errorf("kmsutil: failed to encrypt: %w", err)
	// }

	// return prefix + base64.RawURLEncoding.EncodeToString(out.CiphertextBlob), nil
}

// func client(ctx context.Context) (*kms.Client, error) {
// 	cfg, err := config.LoadDefaultConfig(ctx)
// 	if err != nil {
// 		return nil, fmt.Errorf("kmsutil: failed to load aws config: %w", err)
// 	}
// 	return kms.NewFromConfig(cfg), nil
// }
