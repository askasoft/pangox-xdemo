package demos

import (
	"github.com/askasoft/pango/xin"
	"github.com/askasoft/pangox-xdemo/app"
	"github.com/askasoft/pangox-xdemo/app/handlers/demos/pets"
	"github.com/askasoft/pangox-xdemo/app/middles"
)

func Router(rg *xin.RouterGroup) {
	testsAddHandlers(rg.Group("/tests"))

	rg.Use(middles.TokenProtect) // token protect
	rg.Use(app.XCN.Handle)

	rg.GET("/tags/", TagsIndex)
	rg.POST("/tags/", TagsIndex)

	rg.GET("/uploads/", UploadsIndex)

	pets.Router(rg.Group("/pets"))

	chiconvAddHandlers(rg.Group("/chiconv"))

	sg := rg.Group("/sendmail")
	sg.Use(middles.RoleDevelProtect)

	SendmailJobHandler.Router(sg.Group("/1"))
	SendmailJobHandler.Router(sg.Group("/2"))
}
