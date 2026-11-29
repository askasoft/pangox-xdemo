package demos

import (
	"crypto/tls"
	"fmt"
	"time"

	"github.com/askasoft/pango/net/email"
	"github.com/askasoft/pango/xin"
	"github.com/askasoft/pangox-xdemo/app"
	"github.com/askasoft/pangox-xdemo/app/jobs"
	"github.com/askasoft/pangox-xdemo/app/tenant"
	"github.com/askasoft/pangox/xjm"
)

func init() {
	jobs.RegisterJobRun(jobs.JobNameDemoSendmail, NewSendmailJob)
	jobs.RegisterJobArg(jobs.JobNameDemoSendmail, NewSendmailArg)
}

func StartSendmailJob(tt *tenant.Tenant, sno int) error {
	if !tt.SB(fmt.Sprintf("demo_mail%d_enabled", sno)) {
		return nil
	}

	arg := NewSendmailArgBySno(tt, sno)

	return jobs.AppendJobWithArg(tt, jobs.JobNameDemoSendmail, "", arg)
}

type SendmailArg struct {
	jobs.ChainArg

	Host     string        `json:"host" form:"host"`
	Port     int           `json:"port" form:"port"`
	Username string        `json:"username" form:"username"`
	Password string        `json:"password" form:"password"`
	Timeout  time.Duration `json:"timeout" form:"timeout"`
	Insecure bool          `json:"insecure" form:"insecure"`
	Smtputf8 bool          `json:"smtputf8" form:"smtputf8"`
	Fromaddr string        `json:"fromaddr" form:"fromaddr"`
	Toaddr   string        `json:"toaddr" form:"toaddr"`
	Subject  string        `json:"subject" form:"subject"`
	Message  string        `json:"message" form:"message"`
}

func NewSendmailArg(tt *tenant.Tenant) jobs.IArg {
	return NewSendmailArgBySno(tt, 1)
}

func NewSendmailArgBySno(tt *tenant.Tenant, sno int) *SendmailArg {
	sa := &SendmailArg{}

	sa.Host = tt.SV(fmt.Sprintf("demo_mail%d_host", sno))
	sa.Port = tt.SI(fmt.Sprintf("demo_mail%d_port", sno))
	sa.Username = tt.SV(fmt.Sprintf("demo_mail%d_username", sno))
	sa.Password = tt.SV(fmt.Sprintf("demo_mail%d_password", sno))
	sa.Timeout = tt.SD(fmt.Sprintf("demo_mail%d_timeout", sno))
	sa.Insecure = tt.SB(fmt.Sprintf("demo_mail%d_insecure", sno))
	sa.Smtputf8 = tt.SB(fmt.Sprintf("demo_mail%d_smtputf8", sno), true)
	sa.Fromaddr = tt.SV(fmt.Sprintf("demo_mail%d_fromaddr", sno))
	sa.Toaddr = tt.SV(fmt.Sprintf("demo_mail%d_toaddr", sno))

	td := app.FormatTime(time.Now())
	sa.Subject = fmt.Sprintf(tt.SV(fmt.Sprintf("demo_mail%d_subject", sno)), td)
	sa.Message = fmt.Sprintf(tt.SV(fmt.Sprintf("demo_mail%d_message", sno)), td)

	return sa
}

func (sa *SendmailArg) Bind(c *xin.Context) error {
	return c.Bind(sa)
}

type SendmailJob struct {
	*jobs.JobRunner[SendmailArg]

	jobs.JobState
}

func NewSendmailJob(tt *tenant.Tenant, job *xjm.Job) jobs.IJobRunner {
	sj := &SendmailJob{}

	sj.JobRunner = jobs.NewJobRunner[SendmailArg](tt, job)

	sj.ChainArg = sj.Arg.ChainArg
	return sj
}

func (sj *SendmailJob) Run() error {
	ss := &email.SMTPSender{}
	em := &email.Email{}

	ss.Host = sj.Arg.Host
	if ss.Host == "" {
		return fmt.Errorf("mail host is required")
	}

	ss.Port = sj.Arg.Port
	if ss.Port <= 0 {
		return fmt.Errorf("mail host port (%d) is invalie", ss.Port)
	}

	ss.Username = sj.Arg.Username
	ss.Password = sj.Arg.Password

	ss.Timeout = sj.Arg.Timeout
	if sj.Arg.Insecure {
		ss.TLSConfig = &tls.Config{ServerName: ss.Host, InsecureSkipVerify: true} //nolint: gosec
	}

	if err := em.SetFrom(sj.Arg.Fromaddr); err != nil {
		return err
	}

	if err := em.SetTo(sj.Arg.Toaddr); err != nil {
		return err
	}

	sj.Logger.Infof("Send mail %q -> %q", sj.Arg.Fromaddr, sj.Arg.Toaddr)

	em.Subject = sj.Arg.Subject
	em.Message = sj.Arg.Message

	if err := ss.Dial(); err != nil {
		return err
	}
	defer ss.Close()

	if !sj.Arg.Smtputf8 {
		ss.DelExtension("SMTPUTF8")
	}

	if err := ss.Login(); err != nil {
		return err
	}

	return ss.Send(em)
}
