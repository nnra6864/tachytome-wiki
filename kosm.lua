local Base = {
    site = kosm_starlight.App,
}

local Params = {
    look = kosm.text("krystallos"),
}

return {
    Base   = Base,
    Params = Params,
    kosmos = kosm.takes(Params, function(params)
        local look      = _G["kosm_" .. params.look]
        local site      = kosm_starlight.fromLook(look.look())
        site.light      = kosm_starlight.schemeFrom(look.light_look().theme)
        site.directory  = "."
        site.font       = "Maple Mono"
        return { site = site }
    end),
}
