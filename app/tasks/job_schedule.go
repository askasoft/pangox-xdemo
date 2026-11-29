package tasks

import (
	"time"

	"github.com/askasoft/pango/sch"
	"github.com/askasoft/pango/tmu"
	"github.com/askasoft/pangox-xdemo/app/jobs"
	"github.com/askasoft/pangox-xdemo/app/jobs/demos"
	"github.com/askasoft/pangox-xdemo/app/jobs/pets"
	"github.com/askasoft/pangox-xdemo/app/tenant"
)

type jobScheduleConfig struct {
	cfgkey string
	jbname string
	jcname string
	fstart func(tt *tenant.Tenant) error
}

var jobScheduleConfigs = []jobScheduleConfig{
	{"demo_mail1_schedule", jobs.JobNameDemoSendmail, "", func(tt *tenant.Tenant) error { return demos.StartSendmailJob(tt, 1) }},
	{"demo_mail2_schedule", jobs.JobNameDemoSendmail, "", func(tt *tenant.Tenant) error { return demos.StartSendmailJob(tt, 2) }},
	{"demo_pets_reset_schedule", "", jobs.JobChainPetReset, pets.PetResetJobChainStart},
}

func JobSchedule() {
	_ = tenant.Iterate(func(tt *tenant.Tenant) error {
		for _, jsc := range jobScheduleConfigs {
			switch {
			case jsc.jbname != "":
				if err := startScheduleJob(tt, jsc.cfgkey, jsc.jcname, jsc.fstart); err != nil {
					return err
				}
			case jsc.jcname != "":
				if err := startScheduleJobChain(tt, jsc.cfgkey, jsc.jcname, jsc.fstart); err != nil {
					return err
				}
			}
		}
		return nil
	})
}

func makeScheduleCron(tt *tenant.Tenant, key string) *sch.Cron {
	expr := tt.SV(key)
	if expr == "" {
		return nil
	}

	periodic, err := sch.ParsePeriodic(expr)
	if err != nil {
		tt.Logger("SCH").Errorf("Invalid setting %q: %v", key, err)
		return nil
	}

	cexpr := periodic.Cron()
	cron, err := sch.ParseCron(cexpr)
	if err != nil {
		tt.Logger("SCH").Errorf("Invalid cron expression %q: %v", cexpr, err)
		return nil
	}

	return &cron
}

func startScheduleJob(tt *tenant.Tenant, key, jbname string, fn func(tt *tenant.Tenant) error) error {
	cron := makeScheduleCron(tt, key)
	if cron == nil {
		return nil
	}

	tjm := tt.JM()
	jb, err := tjm.FindJob(jbname, false)
	if err != nil {
		return err
	}

	now := time.Now()
	stm := tmu.TruncateMinutes(now).Add(-time.Minute)

	if jb != nil && jb.CreatedAt.After(stm) {
		stm = jb.CreatedAt
	}

	jtm := cron.Next(stm)
	if jtm.Before(now) {
		return fn(tt)
	}

	return nil
}

func startScheduleJobChain(tt *tenant.Tenant, key, jcname string, fn func(tt *tenant.Tenant) error) error {
	cron := makeScheduleCron(tt, key)
	if cron == nil {
		return nil
	}

	tjc := tt.JC()
	jc, err := tjc.FindJobChain(jcname, false)
	if err != nil {
		return err
	}

	now := time.Now()
	stm := tmu.TruncateMinutes(now).Add(-time.Minute)

	if jc != nil && jc.CreatedAt.After(stm) {
		stm = jc.CreatedAt
	}

	jtm := cron.Next(stm)
	if jtm.Before(now) {
		return fn(tt)
	}

	return nil
}
