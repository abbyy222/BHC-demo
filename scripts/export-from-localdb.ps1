# Step 1 of 2: Export sections, questions, and options from LocalDB to JSON.
# Requires no password — uses Windows Integrated Security.
#
# Run from repo root:
#   powershell -ExecutionPolicy Bypass -File scripts/export-from-localdb.ps1

$ErrorActionPreference = "Stop"

$connStr = "Server=(localdb)\MSSQLLocalDB;Database=sme_mall;Integrated Security=true;TrustServerCertificate=true;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()
Write-Host "Connected to (localdb)\MSSQLLocalDB"

function Invoke-Query($sql) {
    $cmd = $conn.CreateCommand()
    $cmd.CommandText = $sql
    $reader = $cmd.ExecuteReader()
    $rows = @()
    while ($reader.Read()) {
        $row = @{}
        for ($i = 0; $i -lt $reader.FieldCount; $i++) {
            $val = $reader.GetValue($i)
            $row[$reader.GetName($i)] = if ($val -is [DBNull]) { $null } else { $val }
        }
        $rows += [PSCustomObject]$row
    }
    $reader.Close()
    return $rows
}

# Canonical section IDs for both assessment types
$sectionIds = "14,15,16,17,18,19,20,34,35,36,37,52,53,54,55"

Write-Host "Exporting sections..."
$sections = Invoke-Query @"
SELECT id,
       section_title  AS name,
       slug,
       survey_id      AS assessment_survey_id
FROM sections
WHERE id IN ($sectionIds)
ORDER BY id
"@
Write-Host "  $($sections.Count) sections"

Write-Host "Exporting questions..."
$questions = Invoke-Query @"
SELECT id,
       CAST(uuid AS NVARCHAR(36))  AS guid,
       section_id,
       parent_question_id,
       question                    AS question_text,
       question_type,
       [limit]                     AS max_selections
FROM questions
WHERE section_id IN ($sectionIds)
ORDER BY id
"@
Write-Host "  $($questions.Count) questions"

$questionIds = ($questions | ForEach-Object { $_.id }) -join ","

Write-Host "Exporting options..."
$options = Invoke-Query @"
SELECT id,
       question_id,
       [option]                                      AS option_text,
       ISNULL(weight, 0)                             AS score,
       CAST(ISNULL(requires_validation, 0) AS BIT)  AS triggers_followup
FROM options
WHERE question_id IN ($questionIds)
  AND deleted_at IS NULL
ORDER BY id
"@
Write-Host "  $($options.Count) options"

$conn.Close()

$export = @{
    sections  = $sections
    questions = $questions
    options   = $options
}

$outPath = Join-Path $PSScriptRoot "mssql-export.json"
$export | ConvertTo-Json -Depth 5 | Out-File -FilePath $outPath -Encoding utf8
Write-Host "`nExport saved to: $outPath"
Write-Host "Now run: npx ts-node scripts/migrate-from-mssql.ts"
