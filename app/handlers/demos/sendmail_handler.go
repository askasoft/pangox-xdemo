package demos

import (
	"net/http"

	"github.com/askasoft/pango/num"
	"github.com/askasoft/pango/str"
	"github.com/askasoft/pango/xin"
	"github.com/askasoft/pangox-xdemo/app/args"
	"github.com/askasoft/pangox-xdemo/app/handlers"
	"github.com/askasoft/pangox-xdemo/app/jobs"
	"github.com/askasoft/pangox-xdemo/app/jobs/demos"
	"github.com/askasoft/pangox-xdemo/app/middles"
	"github.com/askasoft/pangox-xdemo/app/tenant"
	"github.com/askasoft/pangox-xdemo/app/utils/tbsutil"
)

var SendmailJobHandler = handlers.NewJobHandler(newSendmailJobController)

func init() {
	handlers.RegisterJobCtxbinder(jobs.JobNameDemoSendmail, bindSendmailJobCtx)
	handlers.RegisterJobArgbinder(jobs.JobNameDemoSendmail, bindSendmailJobArg)
}

func newSendmailJobController() handlers.JobCtrl {
	jc := &SendmailJobController{
		JobController: handlers.JobController{
			Name:     jobs.JobNameDemoSendmail,
			Template: "demos/sendmail_job",
		},
	}
	return jc
}

type SendmailJobController struct {
	handlers.JobController
}

func bindSendmailJobCtx(c *xin.Context, h xin.H) {
	tt := tenant.Get(c)

	sno := 1
	if ss := str.FieldsByte(c.Request.URL.Path, '/'); len(ss) > 0 {
		sno = num.Atoi(ss[len(ss)-1], sno)
	}

	h["Arg"] = demos.NewSendmailArgBySno(tt, sno)
	h["SendmailInsecureMap"] = tbsutil.GetDemoSendmailInsecureMap(c.Locale)
	h["SendmailSmtputf8Map"] = tbsutil.GetDemoSendmailSmtputf8Map(c.Locale)
}

func (sjc *SendmailJobController) Index(c *xin.Context) {
	h := sjc.H(c)

	bindSendmailJobCtx(c, h)

	c.HTML(http.StatusOK, sjc.Template, h)
}

func bindSendmailJobArg(c *xin.Context) (jobs.IChainArg, bool) {
	sa := &demos.SendmailArg{}

	if err := sa.Bind(c); err != nil {
		args.AddBindErrors(c, err, "demo.sendmail.")
		c.JSON(http.StatusBadRequest, middles.E(c))
		return nil, false
	}

	return sa, true
}

func (sjc *SendmailJobController) Start(c *xin.Context) {
	if sa, ok := bindSendmailJobArg(c); ok {
		sjc.SetParam(sa)
		sjc.JobController.Start(c)
	}
}
