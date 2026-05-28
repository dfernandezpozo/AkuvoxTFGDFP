import asyncio, httpx

async def test():
    auth = httpx.BasicAuth('admin', 'Abcd@1234')
    async with httpx.AsyncClient(verify=False) as c:
        r = await c.post('http://192.168.246.35/api/', json={'target':'schedule','action':'get'}, auth=auth)
        items = r.json()['data']['item']
        print('Schedules actuales:')
        for i in items:
            print('  ID=' + i['ID'] + ' DisplayID=' + i['DisplayID'] + ' Name=' + i['Name'])

        last_id = items[-1]['ID']
        r2 = await c.post('http://192.168.246.35/api/', json={
            'target': 'schedule',
            'action': 'set',
            'data': {'item': [{'ID': last_id, 'Name': 'TestEditado', 'TimeStart': '09:00', 'TimeEnd': '18:00'}]}
        }, auth=auth)
        print('set: ' + str(r2.json()))

        r3 = await c.post('http://192.168.246.35/api/', json={
            'target': 'schedule',
            'action': 'del',
            'data': {'item': [{'ID': last_id}]}
        }, auth=auth)
        print('del: ' + str(r3.json()))

asyncio.run(test())
