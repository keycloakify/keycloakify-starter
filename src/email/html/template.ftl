<#--
    The layout around every HTML mail of the login (Keycloak's own templates import this file and wrap their text
    in emailLayout). Old-school tables and inline styles on purpose: Outlook and Gmail.

    Which brand: Keycloak has one e-mail theme per realm and does not tell a template which client the mail is for,
    but the link in the mail carries it (client_id=...). A client listed in theme.properties' yourgrowClients gets
    the yourgrow look; every other mail, and one without a link, gets garDsign's.
-->
<#function brandOf link>
    <#list ((properties.yourgrowClients)!"")?split(",") as client>
        <#local id = client?trim>
        <#if id?has_content && (link?contains("client_id=" + id + "&") || link?ends_with("client_id=" + id))>
            <#return "yourgrow">
        </#if>
    </#list>
    <#return "gardsign">
</#function>

<#macro emailLayout>
<#local brand = brandOf(link!"")>
<#if brand == "yourgrow">
    <#local name = "yourgrow">
    <#local headerColor = "#2D4137">
    <#local bodyColor = "#E5DDD2">
    <#local footerColor = "#162C21">
    <#local linkColor = "#2D4137">
<#else>
    <#local name = "garDsign">
    <#local headerColor = "#353535">
    <#local bodyColor = "#ededed">
    <#local footerColor = "#212121">
    <#local linkColor = "#35ac73">
</#if>
<html>
<head>
  <title>${name}</title>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { margin: 0 !important; padding: 0 !important; }
    a { color: ${linkColor}; font-weight: bold; }
  </style>
</head>
<body style="margin:0; padding:0; background-color:#ffffff;">
<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0; padding:0; font-family: Helvetica, Arial, sans-serif; font-size: 16px; line-height: 1.5;">
  <tr>
    <td align="center">
      <table cellpadding="0" cellspacing="0" border="0" width="600" style="width:600px; max-width:100%;">
        <tr>
          <td style="background-color: ${headerColor}; padding: 16px 25px;">
            <#if brand == "yourgrow">
              <span style="color:#ffffff; font-size: 22px; font-weight: bold;">yourgrow</span>
            <#else>
              <img width="140" alt="garDsign" src="https://app.gardsign.com/img/gdn-logo-wit.png" style="display:block; border:0;" />
            </#if>
          </td>
        </tr>
        <tr>
          <td style="background-color: ${bodyColor}; color: #353535; padding: 40px 25px;">
            <#nested>
          </td>
        </tr>
        <tr>
          <td align="center" style="background-color: ${footerColor}; color: #ffffff; padding: 12px 25px; font-size: 13px;">
            &copy; ${.now?string("yyyy")} ${name}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
</#macro>
