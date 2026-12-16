// Root branch Pages can publish independently from the Actions artifact.
import {cpSync,rmSync} from "node:fs"
rmSync("assets",{recursive:true,force:true})
cpSync("dist",".",{recursive:true})
