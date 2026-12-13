# export
`POST /export` writes the user's data to the private `exports` bucket and returns a ten-minute link. One file per user, overwritten; it stays until the next export.
